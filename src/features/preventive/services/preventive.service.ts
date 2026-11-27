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
    const activeScheduleCount = visibleSchedules.filter((s) => s.status === 'ACTIVE').length;
    const dueSoonCount = visibleSchedules.filter(
      (s) => s.status === 'ACTIVE' && new Date(s.nextDueAt).getTime() <= soonThresholdMs
    ).length;

    return {
      alerts,
      schedules: visibleSchedules,
      dismissedCount: schedules.filter((s) => s.status === 'DISMISSED').length,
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

    if (input.assignedStaffId) {
      const staff = await prisma.user.findFirst({
        where: {
          id: input.assignedStaffId,
          role: 'STAFF',
          ...(existing.departmentId ? { departmentId: existing.departmentId } : {}),
        },
        select: { id: true },
      });
      if (!staff) {
        throw new PreventiveServiceError(
          'Assigned technician must belong to the schedule department.',
          400
        );
      }
    }

    const updated = await prisma.preventiveSchedule.update({
      where: { id: scheduleId },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.assignedStaffId !== undefined ? { assignedStaffId: input.assignedStaffId } : {}),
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
