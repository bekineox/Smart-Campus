import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  BLOCKER_CLEARED_ACTION,
  BLOCKER_SET_ACTION,
  canExecuteIssueWork,
  CLEARED_BLOCKER_DATA,
  getIssueExecuteForbiddenMessage,
  getWorkBlockerMeta,
  isBlockerEligibleStatus,
  parseBlockerFromIssue,
  type AuthenticatedUser,
  type IssueBlockerInfo,
  type SetIssueBlockerDto,
} from '@smart-campus/shared';
import { getClientIp, getUserAgent } from '../../common/utils/request-meta';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

const BLOCKER_ISSUE_SELECT = {
  id: true,
  status: true,
  activeBlockerReason: true,
  activeBlockerEtaNote: true,
  activeBlockerSetAt: true,
  activeBlockerSetById: true,
  activeBlockerSetByName: true,
} as const;

@Injectable()
export class WorkBlockerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async getLatestBlockersForIssues(
    issueIds: string[],
  ): Promise<Map<string, IssueBlockerInfo | null>> {
    const result = new Map<string, IssueBlockerInfo | null>();
    if (issueIds.length === 0) return result;

    try {
      const issues = await this.prisma.issue.findMany({
        where: { id: { in: issueIds } },
        select: BLOCKER_ISSUE_SELECT,
      });

      for (const issue of issues) {
        result.set(issue.id, parseBlockerFromIssue(issue));
      }
    } catch (err) {
      console.warn('Unable to load issue work blockers:', err);
    }

    return result;
  }

  async getLatestBlockerForIssue(
    issueId: string,
    status?: string | null,
  ): Promise<IssueBlockerInfo | null> {
    if (!isBlockerEligibleStatus(status)) {
      return null;
    }

    try {
      const issue = await this.prisma.issue.findUnique({
        where: { id: issueId },
        select: BLOCKER_ISSUE_SELECT,
      });
      return parseBlockerFromIssue(issue);
    } catch (err) {
      console.warn('Unable to load issue work blocker:', err);
      return null;
    }
  }

  async setIssueBlocker(
    issueId: string,
    payload: SetIssueBlockerDto,
    user: AuthenticatedUser,
    req?: Request,
  ): Promise<IssueBlockerInfo | null> {
    const issue = await this.prisma.issue.findUnique({
      where: { id: issueId },
      select: {
        id: true,
        title: true,
        status: true,
        authorId: true,
        assignedDepartmentId: true,
        assignedStaffId: true,
        helpers: { select: { userId: true } },
      },
    });

    if (!issue) {
      throw new NotFoundException(`Issue with ID ${issueId} not found`);
    }

    if (!canExecuteIssueWork(user, issue)) {
      throw new ForbiddenException(getIssueExecuteForbiddenMessage(user));
    }

    if (!isBlockerEligibleStatus(issue.status)) {
      throw new BadRequestException(
        'Work blockers can only be updated on active tickets before verification.',
      );
    }

    const now = new Date();
    const cleanEta = payload.etaNote?.trim() || null;
    const ipAddress = req ? getClientIp(req) : null;
    const userAgent = req ? getUserAgent(req) : null;

    if (!payload.reason) {
      await this.prisma.$transaction(async (tx) => {
        await tx.issue.update({
          where: { id: issueId },
          data: {
            updatedAt: now,
            ...CLEARED_BLOCKER_DATA,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: BLOCKER_CLEARED_ACTION,
            targetType: 'Issue',
            targetId: issueId,
            metadata: JSON.parse(
              JSON.stringify({
                title: issue.title,
                clearedByName: user.name ?? null,
              }),
            ),
            ipAddress,
            userAgent,
          },
        });
      });

      if (issue.authorId) {
        await this.notifications
          .createNotification(
            issue.authorId,
            `Work blocker cleared on "${issue.title}" — repair work can resume.`,
            issueId,
          )
          .catch((err) => console.warn('Blocker clear notification skipped:', err));
      }

      return null;
    }

    const meta = getWorkBlockerMeta(payload.reason);
    const activeBlockerFields = {
      activeBlockerReason: meta.reason,
      activeBlockerEtaNote: cleanEta,
      activeBlockerSetAt: now,
      activeBlockerSetById: user.id,
      activeBlockerSetByName: user.name?.trim() || null,
    };

    await this.prisma.$transaction(async (tx) => {
      await tx.issue.update({
        where: { id: issueId },
        data: {
          updatedAt: now,
          ...activeBlockerFields,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: BLOCKER_SET_ACTION,
          targetType: 'Issue',
          targetId: issueId,
          metadata: JSON.parse(
            JSON.stringify({
              title: issue.title,
              reason: meta.reason,
              label: meta.label,
              etaNote: cleanEta,
              setByName: user.name ?? null,
            }),
          ),
          ipAddress,
          userAgent,
        },
      });
    });

    const etaSuffix = cleanEta ? ` (ETA: ${cleanEta})` : '';

    if (issue.authorId) {
      await this.notifications
        .createNotification(
          issue.authorId,
          `Update on "${issue.title}": ${meta.label}${etaSuffix}.`,
          issueId,
        )
        .catch((err) => console.warn('Student blocker notification skipped:', err));
    }

    if (issue.assignedDepartmentId && !user.isManager) {
      await this.notifications
        .notifyDepartmentManagers(
          issue.assignedDepartmentId,
          `Blocker flagged on "${issue.title}" by ${user.name || 'Technician'}: ${meta.label}${etaSuffix}.`,
          issueId,
        )
        .catch((err) => console.warn('Manager blocker notification skipped:', err));
    } else if (!issue.assignedDepartmentId) {
      await this.notifications
        .notifyAdmins(
          `Blocker flagged on "${issue.title}": ${meta.label}${etaSuffix}.`,
          issueId,
        )
        .catch((err) => console.warn('Admin blocker notification skipped:', err));
    }

    return parseBlockerFromIssue({
      status: issue.status,
      ...activeBlockerFields,
    });
  }

  async clearBlockerOnTerminalTransition(
    issueId: string,
    nextStatus: string,
    title: string,
    user: AuthenticatedUser,
    req?: Request,
    hadActiveBlocker?: boolean,
  ): Promise<void> {
    if (isBlockerEligibleStatus(nextStatus)) return;
    try {
      let shouldClear = hadActiveBlocker;
      if (shouldClear === undefined) {
        const existing = await this.prisma.issue.findUnique({
          where: { id: issueId },
          select: { activeBlockerReason: true },
        });
        shouldClear = Boolean(existing?.activeBlockerReason);
      }
      if (!shouldClear) return;

      await this.prisma.issue
        .update({
          where: { id: issueId },
          data: { ...CLEARED_BLOCKER_DATA },
        })
        .catch(() => undefined);

      await this.prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: BLOCKER_CLEARED_ACTION,
          targetType: 'Issue',
          targetId: issueId,
          metadata: JSON.parse(
            JSON.stringify({
              title,
              clearedByName: user.name ?? null,
              reason: 'status_transition',
              nextStatus,
            }),
          ),
          ipAddress: req ? getClientIp(req) : null,
          userAgent: req ? getUserAgent(req) : null,
        },
      });
    } catch (err) {
      console.warn('Auto-clear blocker skipped:', err);
    }
  }
}
