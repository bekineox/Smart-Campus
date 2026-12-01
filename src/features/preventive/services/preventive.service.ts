import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import type { AuthenticatedUser } from '@/lib/auth';
import type {
  CreatePreventiveScheduleDto,
  UpdatePreventiveScheduleDto,
} from '@/shared';
import {
  detectRecurringFaults,
  type ChronicFaultAlert,
} from '@/features/preventive/utils/recurring-detector';
import {
  createNotification,
  notifyDepartmentManagers,
} from '@/features/notifications/services/notification.service';

export class PreventiveServiceError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'PreventiveServiceError';
    this.status = status;
  }
}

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
  const prefixed = trimmed.toUpperCase().startsWith('[PM]')
    ? trimmed
    : `[PM] ${trimmed}`;
  return prefixed.slice(0, 100);
}

function assertManagerOrAdmin(user: AuthenticatedUser) {
  if (user.role === 'ADMIN') return;
  if (user.role === 'STAFF' && user.isManager) {
    if (!user.departmentId) {
      throw new PreventiveServiceError(
        'Your manager account is not assigned to a department.',
        403
      );
    }
    return;
  }
  throw new PreventiveServiceError(
    'Only campus administrators and department managers can manage preventive maintenance.',
    403
  );
}

export class PreventiveService {
  static async getOverviewForUser(user: AuthenticatedUser, windowDays = 30) {
    assertManagerOrAdmin(user);

    // Automatically materialize any due ACTIVE preventive schedules before computing alerts/roster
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
      prisma.issue.findMany({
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
      prisma.preventiveSchedule.findMany({
        where: scheduleWhere,
        include: scheduleInclude,
        orderBy: [{ status: 'asc' }, { nextDueAt: 'asc' }],
      }),
    ]);

    const detected = detectRecurringFaults(recentIssues, {
      windowDays: safeWindowDays,
    });

    // Exclude patterns already covered by an active, paused, or dismissed schedule
    const handledFingerprints = new Set(schedules.map((s) => s.fingerprintKey));
    const alerts: ChronicFaultAlert[] = detected.filter(
      (alert) => !handledFingerprints.has(alert.fingerprintKey)
    );

    const nowMs = Date.now();
    const soonThresholdMs = nowMs + 7 * 24 * 60 * 60 * 1000;

    const visibleSchedules = schedules.filter((s) => s.status !== 'DISMISSED');
    const dismissedSchedules = schedules.filter((s) => s.status === 'DISMISSED');
    const activeScheduleCount = visibleSchedules.filter((s) => s.status === 'ACTIVE').length;
    const dueSoonCount = visibleSchedules.filter(
      (s) => s.status === 'ACTIVE' && new Date(s.nextDueAt).getTime() <= soonThresholdMs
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

  static async createOrUpdateSchedule(
    user: AuthenticatedUser,
    input: CreatePreventiveScheduleDto
  ) {
    assertManagerOrAdmin(user);

    let departmentId = input.departmentId ?? null;
    if (user.role === 'STAFF') {
      if (departmentId && departmentId !== user.departmentId) {
        throw new PreventiveServiceError(
          'Department managers can only schedule preventive work for their own department.',
          403
        );
      }
      departmentId = user.departmentId ?? null;
    }

    if (departmentId) {
      const dept = await prisma.department.findFirst({
        where: { id: departmentId, isOperational: true },
        select: { id: true },
      });
      if (!dept) {
        throw new PreventiveServiceError(
          'Selected department must exist and be operational.',
          400
        );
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
      const staff = await prisma.user.findFirst({
        where: staffWhere,
        select: { id: true, departmentId: true },
      });
      if (!staff) {
        throw new PreventiveServiceError(
          'Assigned technician must be a staff member in the selected department.',
          400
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

    const { schedule, createdIssue } = await prisma.$transaction(async (tx) => {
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
          ...(input.createWorkOrderNow && status === 'ACTIVE'
            ? { lastGeneratedAt: now }
            : {}),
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
        assignedStaffId
      );
    }

    return { schedule, createdIssue };
  }

  static async updateSchedule(
    user: AuthenticatedUser,
    scheduleId: string,
    input: UpdatePreventiveScheduleDto
  ) {
    assertManagerOrAdmin(user);

    const existing = await prisma.preventiveSchedule.findUnique({
      where: { id: scheduleId },
    });
    if (!existing) {
      throw new PreventiveServiceError('Preventive schedule not found.', 404);
    }
    if (user.role === 'STAFF' && existing.departmentId !== user.departmentId) {
      throw new PreventiveServiceError(
        'You can only manage preventive schedules in your own department.',
        403
      );
    }

    if (
      user.role === 'STAFF' &&
      input.departmentId !== undefined &&
      input.departmentId !== existing.departmentId
    ) {
      throw new PreventiveServiceError(
        'Only campus administrators can reassign preventive schedules across departments.',
        403
      );
    }

    const nextDepartmentId =
      input.departmentId !== undefined ? input.departmentId : existing.departmentId;

    if (input.departmentId) {
      const dept = await prisma.department.findFirst({
        where: { id: input.departmentId, isOperational: true },
        select: { id: true },
      });
      if (!dept) {
        throw new PreventiveServiceError(
          'Selected department must exist and be operational.',
          400
        );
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
      const staff = await prisma.user.findFirst({
        where: {
          id: nextAssignedStaffId,
          role: 'STAFF',
          isActive: true,
          ...(nextDepartmentId ? { departmentId: nextDepartmentId } : {}),
        },
        select: { id: true },
      });
      if (!staff) {
        throw new PreventiveServiceError(
          'Assigned technician must be an active staff member in the schedule department.',
          400
        );
      }
    }

    const updated = await prisma.preventiveSchedule.update({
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

    return updated;
  }

  static async deleteSchedule(user: AuthenticatedUser, scheduleId: string) {
    assertManagerOrAdmin(user);

    const existing = await prisma.preventiveSchedule.findUnique({
      where: { id: scheduleId },
      select: { id: true, departmentId: true },
    });
    if (!existing) {
      throw new PreventiveServiceError('Preventive schedule not found.', 404);
    }
    if (user.role === 'STAFF' && existing.departmentId !== user.departmentId) {
      throw new PreventiveServiceError(
        'You can only remove preventive schedules in your own department.',
        403
      );
    }

    await prisma.preventiveSchedule.delete({ where: { id: scheduleId } });
    return { deleted: true };
  }

  static async triggerScheduleRun(user: AuthenticatedUser, scheduleId: string) {
    assertManagerOrAdmin(user);

    const existing = await prisma.preventiveSchedule.findUnique({
      where: { id: scheduleId },
    });
    if (!existing) {
      throw new PreventiveServiceError('Preventive schedule not found.', 404);
    }
    if (user.role === 'STAFF' && existing.departmentId !== user.departmentId) {
      throw new PreventiveServiceError(
        'You can only run preventive schedules in your own department.',
        403
      );
    }
    if (existing.status === 'DISMISSED') {
      throw new PreventiveServiceError(
        'Cannot run a dismissed preventive pattern.',
        400
      );
    }

    const now = new Date();
    const nextDueAt = addDays(now, existing.intervalDays);

    const { schedule, issue } = await prisma.$transaction(async (tx) => {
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
      existing.assignedStaffId
    );

    return { schedule, issue };
  }

  /**
   * Idempotently generates `[PM]` work orders for ACTIVE schedules whose `nextDueAt <= now`.
   * Uses a conditional atomic `updateMany` inside each transaction so concurrent dashboard
   * loads or cron sweeps never generate duplicate tickets for the same cycle.
   */
  static async runDueSchedules(options?: {
    departmentId?: string;
    fallbackActorId?: string;
    limit?: number;
  }): Promise<{ processedCount: number; createdIssueIds: string[] }> {
    const scheduleClient = (
      prisma as unknown as {
        preventiveSchedule?: {
          findMany?: typeof prisma.preventiveSchedule.findMany;
        };
      }
    ).preventiveSchedule;

    if (!scheduleClient?.findMany) {
      return { processedCount: 0, createdIssueIds: [] };
    }

    const now = new Date();
    const take = Math.min(Math.max(options?.limit ?? 20, 1), 50);

    const dueSchedules = await scheduleClient.findMany({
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
        const anyUser = await prisma.user.findFirst({
          where: { role: { in: ['ADMIN', 'STAFF'] }, isActive: true },
          select: { id: true },
        });
        actorId = anyUser?.id ?? null;
        if (actorId) fallbackUserId = actorId;
      }

      if (!actorId) continue;

      const nextDueAt = addDays(now, due.intervalDays);

      const created = await prisma.$transaction(async (tx) => {
        const txSchedule = tx.preventiveSchedule as unknown as {
          updateMany?: typeof tx.preventiveSchedule.updateMany;
          update?: typeof tx.preventiveSchedule.update;
        };

        if (typeof txSchedule.updateMany === 'function') {
          const claimed = await txSchedule.updateMany({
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
        } else if (typeof txSchedule.update === 'function') {
          await txSchedule.update({
            where: { id: due.id },
            data: { lastGeneratedAt: now, nextDueAt },
          });
        } else {
          return null;
        }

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
          due.assignedStaffId
        );
      }
    }

    return {
      processedCount: createdIssueIds.length,
      createdIssueIds,
    };
  }

  private static async dispatchWorkOrderNotifications(
    issueId: string,
    title: string,
    departmentId: string | null,
    assignedStaffId: string | null
  ) {
    try {
      if (assignedStaffId) {
        await createNotification(
          assignedStaffId,
          `Preventive checkup scheduled and assigned to you: "${title}"`,
          issueId
        );
      } else if (departmentId) {
        await notifyDepartmentManagers(
          departmentId,
          `New preventive maintenance checkup created: "${title}"`,
          issueId
        );
      }
    } catch (err) {
      console.warn('Preventive notification skipped:', err);
    }
  }
}
