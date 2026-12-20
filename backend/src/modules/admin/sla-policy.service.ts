import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import {
  CLEARED_BLOCKER_DATA,
  getSlaHoursForPriority,
  slaPolicyToTargetMap,
  type AuthenticatedUser,
  type UpdateSlaPolicyDto,
} from '@smart-campus/shared';
import { AuditService } from '../../common/services/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { getEscalatedPriority } from './routing.service';

export interface SlaPolicyConfig {
  id: string;
  criticalHours: number;
  highHours: number;
  mediumHours: number;
  lowHours: number;
  verificationReminderHours: number;
  autoCloseVerificationHours: number;
  autoBumpPriorityOnSweep: boolean;
  lastSweepAt: string | null;
  lastSweepSummary: {
    escalatedCount?: number;
    pausedByBlockerCount?: number;
    verificationRemindedCount?: number;
    verificationAutoClosedCount?: number;
  } | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export const DEFAULT_SLA_POLICY: SlaPolicyConfig = {
  id: 'default',
  criticalHours: 4,
  highHours: 24,
  mediumHours: 72,
  lowHours: 168,
  verificationReminderHours: 48,
  autoCloseVerificationHours: 120,
  autoBumpPriorityOnSweep: true,
  lastSweepAt: null,
  lastSweepSummary: null,
  updatedAt: null,
  updatedBy: null,
};

const SWEEP_COOLDOWN_MS = 12 * 60 * 60 * 1000;

@Injectable()
export class SlaPolicyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async getPolicy(): Promise<SlaPolicyConfig> {
    const row = await this.prisma.slaPolicy.findUnique({
      where: { id: 'default' },
      include: { updatedBy: { select: { name: true, email: true } } },
    });

    if (!row) {
      return DEFAULT_SLA_POLICY;
    }

    return {
      id: row.id,
      criticalHours: row.criticalHours,
      highHours: row.highHours,
      mediumHours: row.mediumHours,
      lowHours: row.lowHours,
      verificationReminderHours: row.verificationReminderHours,
      autoCloseVerificationHours: row.autoCloseVerificationHours,
      autoBumpPriorityOnSweep: row.autoBumpPriorityOnSweep,
      lastSweepAt: row.lastSweepAt ? row.lastSweepAt.toISOString() : null,
      lastSweepSummary: (row.lastSweepSummary as SlaPolicyConfig['lastSweepSummary']) ?? null,
      updatedAt: row.updatedAt.toISOString(),
      updatedBy: row.updatedBy?.name || row.updatedBy?.email || null,
    };
  }

  async updatePolicy(
    actor: AuthenticatedUser,
    input: UpdateSlaPolicyDto,
    req?: Request,
  ): Promise<SlaPolicyConfig> {
    const before = await this.getPolicy();

    const saved = await this.prisma.slaPolicy.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        criticalHours: input.criticalHours,
        highHours: input.highHours,
        mediumHours: input.mediumHours,
        lowHours: input.lowHours,
        verificationReminderHours: input.verificationReminderHours,
        autoCloseVerificationHours: input.autoCloseVerificationHours,
        autoBumpPriorityOnSweep: input.autoBumpPriorityOnSweep,
        updatedById: actor.id,
      },
      update: {
        criticalHours: input.criticalHours,
        highHours: input.highHours,
        mediumHours: input.mediumHours,
        lowHours: input.lowHours,
        verificationReminderHours: input.verificationReminderHours,
        autoCloseVerificationHours: input.autoCloseVerificationHours,
        autoBumpPriorityOnSweep: input.autoBumpPriorityOnSweep,
        updatedById: actor.id,
      },
      include: { updatedBy: { select: { name: true, email: true } } },
    });

    await this.auditService.createAuditLog({
      req,
      actor,
      action: 'admin.sla_policy.update',
      targetType: 'SlaPolicy',
      targetId: 'default',
      metadata: {
        before: {
          criticalHours: before.criticalHours,
          highHours: before.highHours,
          mediumHours: before.mediumHours,
          lowHours: before.lowHours,
          verificationReminderHours: before.verificationReminderHours,
          autoCloseVerificationHours: before.autoCloseVerificationHours,
          autoBumpPriorityOnSweep: before.autoBumpPriorityOnSweep,
        },
        after: {
          criticalHours: saved.criticalHours,
          highHours: saved.highHours,
          mediumHours: saved.mediumHours,
          lowHours: saved.lowHours,
          verificationReminderHours: saved.verificationReminderHours,
          autoCloseVerificationHours: saved.autoCloseVerificationHours,
          autoBumpPriorityOnSweep: saved.autoBumpPriorityOnSweep,
        },
      },
    });

    return {
      id: saved.id,
      criticalHours: saved.criticalHours,
      highHours: saved.highHours,
      mediumHours: saved.mediumHours,
      lowHours: saved.lowHours,
      verificationReminderHours: saved.verificationReminderHours,
      autoCloseVerificationHours: saved.autoCloseVerificationHours,
      autoBumpPriorityOnSweep: saved.autoBumpPriorityOnSweep,
      lastSweepAt: saved.lastSweepAt ? saved.lastSweepAt.toISOString() : null,
      lastSweepSummary: (saved.lastSweepSummary as SlaPolicyConfig['lastSweepSummary']) ?? null,
      updatedAt: saved.updatedAt.toISOString(),
      updatedBy: saved.updatedBy?.name || saved.updatedBy?.email || null,
    };
  }

  async runWatchdogSweep(actor: AuthenticatedUser, req?: Request, now: Date = new Date()) {
    const policy = await this.getPolicy();
    const targetMap = slaPolicyToTargetMap(policy);
    const nowMs = now.getTime();
    const cooldownCutoffMs = nowMs - SWEEP_COOLDOWN_MS;

    const openIssues = await this.prisma.issue.findMany({
      where: {
        status: { in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'] },
      },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        createdAt: true,
        updatedAt: true,
        escalatedAt: true,
        escalationCount: true,
        verificationStartedAt: true,
        verificationRemindedAt: true,
        activeBlockerReason: true,
        assignedDepartmentId: true,
        authorId: true,
      },
    });

    const breachedToEscalate: typeof openIssues = [];
    const verificationToAutoClose: typeof openIssues = [];
    const verificationToRemind: typeof openIssues = [];
    let pausedByBlockerCount = 0;

    for (const issue of openIssues) {
      if (issue.status === 'VERIFICATION') {
        const verificationAnchor = issue.verificationStartedAt ?? issue.updatedAt;
        const verificationAgeHours = (nowMs - verificationAnchor.getTime()) / (60 * 60 * 1000);
        const recentlyReminded =
          issue.verificationRemindedAt !== null &&
          issue.verificationRemindedAt.getTime() >= cooldownCutoffMs;

        if (
          policy.autoCloseVerificationHours > 0 &&
          verificationAgeHours >= policy.autoCloseVerificationHours
        ) {
          verificationToAutoClose.push(issue);
        } else if (
          policy.verificationReminderHours > 0 &&
          verificationAgeHours >= policy.verificationReminderHours &&
          !recentlyReminded
        ) {
          verificationToRemind.push(issue);
        }
        continue;
      }

      if (issue.activeBlockerReason) {
        pausedByBlockerCount += 1;
        continue;
      }

      const recentlyEscalated =
        issue.escalatedAt !== null && issue.escalatedAt.getTime() >= cooldownCutoffMs;
      const targetHours = getSlaHoursForPriority(issue.priority, targetMap);
      const elapsedHours = (nowMs - issue.createdAt.getTime()) / (60 * 60 * 1000);
      if (elapsedHours > targetHours && !recentlyEscalated) {
        breachedToEscalate.push(issue);
      }
    }

    const escalatedIssueIds: string[] = [];
    const autoClosedIssueIds: string[] = [];
    const remindedIssueIds: string[] = [];

    await this.prisma.$transaction(async (tx) => {
      for (const issue of breachedToEscalate) {
        const nextPriority = policy.autoBumpPriorityOnSweep
          ? getEscalatedPriority(issue.priority)
          : issue.priority;

        await tx.issue.update({
          where: { id: issue.id },
          data: {
            priority: nextPriority,
            escalatedAt: now,
            escalationCount: { increment: 1 },
          },
        });
        escalatedIssueIds.push(issue.id);
      }

      for (const issue of verificationToAutoClose) {
        await tx.issue.update({
          where: { id: issue.id },
          data: {
            status: 'RESOLVED',
            verificationStartedAt: null,
            verificationRemindedAt: null,
            autoClosedAt: now,
            ...CLEARED_BLOCKER_DATA,
          },
        });
        autoClosedIssueIds.push(issue.id);
      }

      for (const issue of verificationToRemind) {
        await tx.issue.update({
          where: { id: issue.id },
          data: {
            verificationRemindedAt: now,
            verificationStartedAt: issue.verificationStartedAt ?? issue.updatedAt,
          },
        });
        remindedIssueIds.push(issue.id);
      }
    });

    for (const issue of breachedToEscalate) {
      if (issue.assignedDepartmentId) {
        await this.notifications
          .notifyDepartmentManagers(
            issue.assignedDepartmentId,
            `SLA Watchdog Escalation: "${issue.title}" exceeded its SLA window and was flagged for immediate action.`,
            issue.id,
          )
          .catch(() => undefined);
      } else {
        await this.notifications
          .notifyAdmins(
            `SLA Watchdog Alert: Unassigned issue "${issue.title}" breached its SLA window.`,
            issue.id,
          )
          .catch(() => undefined);
      }
    }

    for (const issue of verificationToAutoClose) {
      await this.notifications
        .createNotification(
          issue.authorId,
          `Your issue "${issue.title}" was automatically marked Resolved after ${policy.autoCloseVerificationHours}h in Verification.`,
          issue.id,
          'VERIFICATION',
        )
        .catch(() => undefined);
    }

    for (const issue of verificationToRemind) {
      await this.notifications
        .createNotification(
          issue.authorId,
          `Verification Reminder: "${issue.title}" has been fixed by Facilities. Please verify or reopen if unresolved.`,
          issue.id,
          'VERIFICATION',
        )
        .catch(() => undefined);
    }

    const summary = {
      escalatedCount: escalatedIssueIds.length,
      escalatedIssueIds,
      pausedByBlockerCount,
      verificationRemindedCount: remindedIssueIds.length,
      verificationAutoClosedCount: autoClosedIssueIds.length,
      autoClosedIssueIds,
      lastSweepAt: now.toISOString(),
    };

    const updatedById = actor.id === 'cron-system' ? null : actor.id;
    await this.prisma.slaPolicy.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        criticalHours: policy.criticalHours,
        highHours: policy.highHours,
        mediumHours: policy.mediumHours,
        lowHours: policy.lowHours,
        verificationReminderHours: policy.verificationReminderHours,
        autoCloseVerificationHours: policy.autoCloseVerificationHours,
        autoBumpPriorityOnSweep: policy.autoBumpPriorityOnSweep,
        lastSweepAt: now,
        lastSweepSummary: summary,
        updatedById,
      },
      update: {
        lastSweepAt: now,
        lastSweepSummary: summary,
      },
    });

    await this.auditService.createAuditLog({
      req,
      actor,
      action: 'admin.sla_policy.sweep',
      targetType: 'SlaPolicy',
      targetId: 'default',
      metadata: summary,
    });

    return summary;
  }
}
