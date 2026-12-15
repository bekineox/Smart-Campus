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
  getIssueExecuteForbiddenMessage,
  getWorkBlockerMeta,
  isBlockerEligibleStatus,
  parseBlockerFromAuditLog,
  type AuthenticatedUser,
  type BlockerAuditLogInput,
  type IssueBlockerInfo,
  type SetIssueBlockerDto,
} from '@smart-campus/shared';
import { getClientIp, getUserAgent } from '../../common/utils/request-meta';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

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
      const logs = await this.prisma.auditLog.findMany({
        where: {
          targetType: 'Issue',
          targetId: { in: issueIds },
          action: { in: [BLOCKER_SET_ACTION, BLOCKER_CLEARED_ACTION] },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          actor: { select: { id: true, name: true } },
        },
      });

      for (const log of logs as unknown as BlockerAuditLogInput[]) {
        if (!log.targetId || result.has(log.targetId)) continue;
        result.set(log.targetId, parseBlockerFromAuditLog(log));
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
    const map = await this.getLatestBlockersForIssues([issueId]);
    return map.get(issueId) ?? null;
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
          data: { updatedAt: now },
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

    const createdLog = await this.prisma.$transaction(async (tx) => {
      await tx.issue.update({
        where: { id: issueId },
        data: { updatedAt: now },
      });

      return tx.auditLog.create({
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
        include: {
          actor: { select: { id: true, name: true } },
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

    return parseBlockerFromAuditLog(createdLog as unknown as BlockerAuditLogInput);
  }

  async clearBlockerOnTerminalTransition(
    issueId: string,
    nextStatus: string,
    title: string,
    user: AuthenticatedUser,
    req?: Request,
  ): Promise<void> {
    if (isBlockerEligibleStatus(nextStatus)) return;
    try {
      const existing = await this.getLatestBlockerForIssue(issueId, 'IN_PROGRESS');
      if (!existing) return;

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
