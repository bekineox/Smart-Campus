import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import {
  detectRecurringFaults,
  type AuthenticatedUser,
  type ChronicFaultAlert,
  type CreatePreventiveScheduleDto,
  type UpdatePreventiveScheduleDto,
} from '@smart-campus/shared';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

const scheduleInclude = {
  department: { select: { id: true, name: true } },
  assignedStaff: {
    select: { id: true, name: true, email: true, availability: true, specialty: true },
  },
  createdBy: { select: { id: true, name: true } },
} satisfies Prisma.PreventiveScheduleInclude;

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

function formatPmIssueTitle(rawTitle: string): string {
  const trimmed = rawTitle.trim();
  const prefixed = trimmed.toUpperCase().startsWith('[PM]') ? trimmed : `[PM] ${trimmed}`;
  return prefixed.slice(0, 100);
}

@Injectable()
export class PreventiveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly auditService: AuditService,
  ) {}

  private assertManagerOrAdmin(user: AuthenticatedUser) {
    if (user.role === 'ADMIN') return;
    if (user.role === 'STAFF' && user.isManager) {
      if (!user.departmentId) {
        throw new ForbiddenException('Your manager account is not assigned to a department.');
      }
      return;
    }
    throw new ForbiddenException(
      'Only campus administrators and department managers can manage preventive maintenance.',
    );
  }

  async getOverviewForUser(user: AuthenticatedUser, windowDays = 30) {
    this.assertManagerOrAdmin(user);

    await this.runDueSchedules({
      departmentId: user.role === 'STAFF' ? user.departmentId ?? undefined : undefined,
      fallbackActorId: user.id,
    }).catch(() => ({ processedCount: 0, createdIssueIds: [] }));

    const safeWindowDays = Math.min(90, Math.max(7, Math.floor(windowDays)));
    const cutoffDate = new Date(Date.now() - safeWindowDays * 24 * 60 * 60 * 1000);

    const issueWhere: Prisma.IssueWhereInput = {
      createdAt: { gte: cutoffDate },
      status: { not: 'REJECTED' },
    };

    const scheduleWhere: Prisma.PreventiveScheduleWhereInput = {};

    if (user.role === 'STAFF' && user.departmentId) {
      issueWhere.assignedDepartmentId = user.departmentId;
      scheduleWhere.departmentId = user.departmentId;
    }

    const [recentIssues, schedules] = await Promise.all([
      this.prisma.issue.findMany({
        where: issueWhere,
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          status: true,
          priority: true,
          location: true,
          latitude: true,
          longitude: true,
          assignedDepartmentId: true,
          assignedDepartment: { select: { id: true, name: true } },
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 500,
      }),
      this.prisma.preventiveSchedule.findMany({
        where: scheduleWhere,
        include: scheduleInclude,
        orderBy: [{ status: 'asc' }, { nextDueAt: 'asc' }],
      }),
    ]);

    const detected = detectRecurringFaults(recentIssues, {
      windowDays: safeWindowDays,
    });

    const handledFingerprints = new Set(schedules.map((s) => s.fingerprintKey));
    const alerts: ChronicFaultAlert[] = detected.filter(
      (alert) => !handledFingerprints.has(alert.fingerprintKey),
    );

    const nowMs = Date.now();
    const soonThresholdMs = nowMs + 7 * 24 * 60 * 60 * 1000;

    const visibleSchedules = schedules.filter((s) => s.status !== 'DISMISSED');
    const dismissedSchedules = schedules.filter((s) => s.status === 'DISMISSED');
    const activeScheduleCount = visibleSchedules.filter((s) => s.status === 'ACTIVE').length;
    const dueSoonCount = visibleSchedules.filter(
      (s) => s.status === 'ACTIVE' && new Date(s.nextDueAt).getTime() <= soonThresholdMs,
    ).length;

    return {
      alerts,
      schedules: visibleSchedules,
      dismissedSchedules,
      dismissedCount: dismissedSchedules.length,
      summary: {
        alertCount: alerts.length,
        criticalPatternCount: alerts.filter((a) => a.severity === 'CRITICAL_PATTERN').length,
        activeScheduleCount,
        dueSoonCount,
      },
    };
  }

  async createOrUpdateSchedule(
    user: AuthenticatedUser,
    input: CreatePreventiveScheduleDto,
    req?: Request,
  ) {
    this.assertManagerOrAdmin(user);

    let departmentId = input.departmentId ?? null;
    if (user.role === 'STAFF') {
      if (departmentId && departmentId !== user.departmentId) {
        throw new ForbiddenException(
          'Department managers can only schedule preventive work for their own department.',
        );
      }
      departmentId = user.departmentId ?? null;
    }

    if (departmentId) {
      const dept = await this.prisma.department.findFirst({
        where: { id: departmentId, isOperational: true },
        select: { id: true },
      });
      if (!dept) {
        throw new BadRequestException('Selected department must exist and be operational.');
      }
    }

    const assignedStaffId = input.assignedStaffId ?? null;
    if (assignedStaffId) {
      const staffWhere: Prisma.UserWhereInput = {
        id: assignedStaffId,
        role: 'STAFF',
      };
      if (departmentId) {
        staffWhere.departmentId = departmentId;
      }
      const staff = await this.prisma.user.findFirst({
        where: staffWhere,
        select: { id: true, departmentId: true },
      });
      if (!staff) {
        throw new BadRequestException(
          'Assigned technician must be a staff member in the selected department.',
        );
      }
      if (!departmentId && staff.departmentId) {
        departmentId = staff.departmentId;
      }
    }

    const fingerprintKey =
      input.fingerprintKey?.trim() || `CUSTOM::${input.category}::${randomUUID().slice(0, 12)}`;
    const now = new Date();
    const intervalDays = input.intervalDays ?? 30;
    const status = input.status ?? 'ACTIVE';
    const nextDueAt = addDays(now, intervalDays);

    const { schedule, createdIssue } = await this.prisma.$transaction(async (tx) => {
      const upserted = await tx.preventiveSchedule.upsert({
        where: { fingerprintKey },
        create: {
          fingerprintKey,
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category,
          priority: input.priority ?? 'MEDIUM',
          location: input.location.trim(),
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          departmentId,
          assignedStaffId,
          createdById: user.id,
          intervalDays,
          sourceIssueCount: input.sourceIssueCount ?? 0,
          status,
          nextDueAt,
          lastGeneratedAt: input.createWorkOrderNow && status === 'ACTIVE' ? now : null,
        },
        update: {
          title: input.title.trim(),
          description: input.description.trim(),
          priority: input.priority ?? 'MEDIUM',
          location: input.location.trim(),
          departmentId,
          assignedStaffId,
          intervalDays,
          sourceIssueCount: input.sourceIssueCount ?? 0,
          status,
          nextDueAt,
          ...(input.createWorkOrderNow && status === 'ACTIVE' ? { lastGeneratedAt: now } : {}),
        },
        include: scheduleInclude,
      });

      let issue: { id: string; title: string; status: string } | null = null;
      if (input.createWorkOrderNow && status === 'ACTIVE') {
        issue = await tx.issue.create({
          data: {
            title: formatPmIssueTitle(upserted.title),
            description: upserted.description,
            category: upserted.category,
            priority: upserted.priority,
            status: assignedStaffId ? 'ASSIGNED' : 'REPORTED',
            location: upserted.location,
            latitude: upserted.latitude,
            longitude: upserted.longitude,
            authorId: user.id,
            assignedDepartmentId: departmentId,
            assignedStaffId,
          },
          select: { id: true, title: true, status: true },
        });
      }

      return { schedule: upserted, createdIssue: issue };
    });

    if (createdIssue) {
      await this.dispatchWorkOrderNotifications(
        createdIssue.id,
        createdIssue.title,
        departmentId,
        assignedStaffId,
      );
    }

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action:
        input.status === 'DISMISSED' ? 'preventive.pattern.dismiss' : 'preventive.schedule.upsert',
      targetType: 'PreventiveSchedule',
      targetId: schedule.id,
      metadata: {
        title: schedule.title,
        category: schedule.category,
        location: schedule.location,
        after: {
          status: input.status,
          intervalDays: input.intervalDays,
          assignedStaffId: input.assignedStaffId ?? null,
          generatedIssueId: createdIssue?.id ?? null,
        },
      },
    });

    return { schedule, createdIssue };
  }

  async updateSchedule(
    user: AuthenticatedUser,
    scheduleId: string,
    input: UpdatePreventiveScheduleDto,
    req?: Request,
  ) {
    this.assertManagerOrAdmin(user);

    const existing = await this.prisma.preventiveSchedule.findUnique({
      where: { id: scheduleId },
    });
    if (!existing) {
      throw new NotFoundException('Preventive schedule not found.');
    }
    if (user.role === 'STAFF' && existing.departmentId !== user.departmentId) {
      throw new ForbiddenException(
        'You can only manage preventive schedules in your own department.',
      );
    }

    if (
      user.role === 'STAFF' &&
      input.departmentId !== undefined &&
      input.departmentId !== existing.departmentId
    ) {
      throw new ForbiddenException(
        'Only campus administrators can reassign preventive schedules across departments.',
      );
    }

    const nextDepartmentId =
      input.departmentId !== undefined ? input.departmentId : existing.departmentId;

    if (input.departmentId) {
      const dept = await this.prisma.department.findFirst({
        where: { id: input.departmentId, isOperational: true },
        select: { id: true },
      });
      if (!dept) {
        throw new BadRequestException('Selected department must exist and be operational.');
      }
    }

    let nextAssignedStaffId = input.assignedStaffId;
    if (
      input.departmentId !== undefined &&
      input.departmentId !== existing.departmentId &&
      input.assignedStaffId === undefined
    ) {
      nextAssignedStaffId = null;
    }

    if (nextAssignedStaffId) {
      const staff = await this.prisma.user.findFirst({
        where: {
          id: nextAssignedStaffId,
          role: 'STAFF',
          isActive: true,
          ...(nextDepartmentId ? { departmentId: nextDepartmentId } : {}),
        },
        select: { id: true },
      });
      if (!staff) {
        throw new BadRequestException(
          'Assigned technician must be an active staff member in the schedule department.',
        );
      }
    }

    const updated = await this.prisma.preventiveSchedule.update({
      where: { id: scheduleId },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.location !== undefined ? { location: input.location.trim() } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.departmentId !== undefined ? { departmentId: nextDepartmentId } : {}),
        ...(nextAssignedStaffId !== undefined ? { assignedStaffId: nextAssignedStaffId } : {}),
        ...(input.intervalDays !== undefined ? { intervalDays: input.intervalDays } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.nextDueAt !== undefined ? { nextDueAt: new Date(input.nextDueAt) } : {}),
      },
      include: scheduleInclude,
    });

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'preventive.schedule.update',
      targetType: 'PreventiveSchedule',
      targetId: scheduleId,
      metadata: { title: updated.title, after: input },
    });

    return updated;
  }

  async deleteSchedule(user: AuthenticatedUser, scheduleId: string, req?: Request) {
    this.assertManagerOrAdmin(user);

    const existing = await this.prisma.preventiveSchedule.findUnique({
      where: { id: scheduleId },
      select: { id: true, departmentId: true },
    });
    if (!existing) {
      throw new NotFoundException('Preventive schedule not found.');
    }
    if (user.role === 'STAFF' && existing.departmentId !== user.departmentId) {
      throw new ForbiddenException(
        'You can only remove preventive schedules in your own department.',
      );
    }

    await this.prisma.preventiveSchedule.delete({ where: { id: scheduleId } });

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'preventive.schedule.delete',
      targetType: 'PreventiveSchedule',
      targetId: scheduleId,
    });

    return { deleted: true };
  }

  async triggerScheduleRun(user: AuthenticatedUser, scheduleId: string, req?: Request) {
    this.assertManagerOrAdmin(user);

    const existing = await this.prisma.preventiveSchedule.findUnique({
      where: { id: scheduleId },
    });
    if (!existing) {
      throw new NotFoundException('Preventive schedule not found.');
    }
    if (user.role === 'STAFF' && existing.departmentId !== user.departmentId) {
      throw new ForbiddenException(
        'You can only run preventive schedules in your own department.',
      );
    }
    if (existing.status === 'DISMISSED') {
      throw new BadRequestException('Cannot run a dismissed preventive pattern.');
    }

    const now = new Date();
    const nextDueAt = addDays(now, existing.intervalDays);

    const { schedule, issue } = await this.prisma.$transaction(async (tx) => {
      const createdIssue = await tx.issue.create({
        data: {
          title: formatPmIssueTitle(existing.title),
          description: existing.description,
          category: existing.category,
          priority: existing.priority,
          status: existing.assignedStaffId ? 'ASSIGNED' : 'REPORTED',
          location: existing.location,
          latitude: existing.latitude,
          longitude: existing.longitude,
          authorId: user.id,
          assignedDepartmentId: existing.departmentId,
          assignedStaffId: existing.assignedStaffId,
        },
        select: { id: true, title: true, status: true, assignedStaffId: true },
      });

      const updatedSchedule = await tx.preventiveSchedule.update({
        where: { id: scheduleId },
        data: {
          status: 'ACTIVE',
          lastGeneratedAt: now,
          nextDueAt,
        },
        include: scheduleInclude,
      });

      return { schedule: updatedSchedule, issue: createdIssue };
    });

    await this.dispatchWorkOrderNotifications(
      issue.id,
      issue.title,
      existing.departmentId,
      existing.assignedStaffId,
    );

    await this.auditService.createAuditLog({
      req,
      actor: user,
      action: 'preventive.schedule.run',
      targetType: 'PreventiveSchedule',
      targetId: scheduleId,
      metadata: {
        title: schedule.title,
        generatedIssueId: issue.id,
        assignedStaffId: issue.assignedStaffId,
      },
    });

    return { schedule, issue };
  }

  async runDueSchedules(options?: {
    departmentId?: string;
    fallbackActorId?: string;
    limit?: number;
  }): Promise<{ processedCount: number; createdIssueIds: string[] }> {
    const now = new Date();
    const take = Math.min(Math.max(options?.limit ?? 20, 1), 50);

    const dueSchedules = await this.prisma.preventiveSchedule.findMany({
      where: {
        status: 'ACTIVE',
        nextDueAt: { lte: now },
        ...(options?.departmentId ? { departmentId: options.departmentId } : {}),
      },
      orderBy: { nextDueAt: 'asc' },
      take,
    });

    if (!dueSchedules || dueSchedules.length === 0) {
      return { processedCount: 0, createdIssueIds: [] };
    }

    let fallbackUserId = options?.fallbackActorId ?? null;
    const createdIssueIds: string[] = [];

    for (const due of dueSchedules) {
      let actorId = due.createdById ?? due.assignedStaffId ?? fallbackUserId;
      if (!actorId) {
        const anyUser = await this.prisma.user.findFirst({
          where: { role: { in: ['ADMIN', 'STAFF'] }, isActive: true },
          select: { id: true },
        });
        actorId = anyUser?.id ?? null;
        if (actorId) fallbackUserId = actorId;
      }

      if (!actorId) continue;

      const nextDueAt = addDays(now, due.intervalDays);

      const created = await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.preventiveSchedule.updateMany({
          where: {
            id: due.id,
            status: 'ACTIVE',
            nextDueAt: { lte: now },
          },
          data: {
            lastGeneratedAt: now,
            nextDueAt,
          },
        });
        if (claimed.count !== 1) return null;

        return tx.issue.create({
          data: {
            title: formatPmIssueTitle(due.title),
            description: due.description,
            category: due.category,
            priority: due.priority,
            status: due.assignedStaffId ? 'ASSIGNED' : 'REPORTED',
            location: due.location,
            latitude: due.latitude,
            longitude: due.longitude,
            authorId: actorId,
            assignedDepartmentId: due.departmentId,
            assignedStaffId: due.assignedStaffId,
          },
          select: { id: true, title: true },
        });
      });

      if (created) {
        createdIssueIds.push(created.id);
        await this.dispatchWorkOrderNotifications(
          created.id,
          created.title,
          due.departmentId,
          due.assignedStaffId,
        );
      }
    }

    return {
      processedCount: createdIssueIds.length,
      createdIssueIds,
    };
  }

  private async dispatchWorkOrderNotifications(
    issueId: string,
    title: string,
    departmentId: string | null,
    assignedStaffId: string | null,
  ) {
    try {
      if (assignedStaffId) {
        await this.notifications.createNotification(
          assignedStaffId,
          `Preventive checkup scheduled and assigned to you: "${title}"`,
          issueId,
        );
      } else if (departmentId) {
        await this.notifications.notifyDepartmentManagers(
          departmentId,
          `New preventive maintenance checkup created: "${title}"`,
          issueId,
        );
      }
    } catch (err) {
      console.warn('Preventive notification skipped:', err);
    }
  }
}
