import { prisma } from '@/lib/prisma';
import { getClientIp, type AuthenticatedUser } from '@/lib/auth';
import type { IssueBlockerInfo, SetIssueBlockerDto } from '@/shared';
import {
  canExecuteIssueWork,
  getIssueExecuteForbiddenMessage,
} from '@/features/issues/utils/issue-permissions';
import {
  BLOCKER_CLEARED_ACTION,
  BLOCKER_SET_ACTION,
  getWorkBlockerMeta,
  isBlockerEligibleStatus,
  parseBlockerFromAuditLog,
  type BlockerAuditLogInput,
} from '@/features/issues/utils/work-blocker';
import {
  createNotification,
  notifyAdmins,
  notifyDepartmentManagers,
} from '@/features/notifications/services/notification.service';

export class WorkBlockerError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'WorkBlockerError';
    this.status = status;
  }
}

export async function getLatestBlockersForIssues(
  issueIds: string[]
): Promise<Map<string, IssueBlockerInfo | null>> {
  const result = new Map<string, IssueBlockerInfo | null>();
  if (issueIds.length === 0) return result;

  try {
    const auditClient = (
      prisma as unknown as {
        auditLog?: {
          findMany: (args: unknown) => Promise<BlockerAuditLogInput[]>;
        };
      }
    ).auditLog;

    if (!auditClient?.findMany) {
      return result;
    }

    const logs = await auditClient.findMany({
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

    for (const log of logs) {
      if (!log.targetId || result.has(log.targetId)) continue;
      result.set(log.targetId, parseBlockerFromAuditLog(log));
    }
  } catch (err) {
    console.warn('Unable to load issue work blockers:', err);
  }

  return result;
}

export async function getLatestBlockerForIssue(
  issueId: string,
  status?: string | null
): Promise<IssueBlockerInfo | null> {
  if (!isBlockerEligibleStatus(status)) {
    return null;
  }
  const map = await getLatestBlockersForIssues([issueId]);
  return map.get(issueId) ?? null;
}

export async function setIssueBlocker(
  issueId: string,
  payload: SetIssueBlockerDto,
  user: AuthenticatedUser,
  req: Request
): Promise<IssueBlockerInfo | null> {
  const issue = await prisma.issue.findUnique({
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
    throw new WorkBlockerError(`Issue with ID ${issueId} not found`, 404);
  }

  if (!canExecuteIssueWork(user, issue)) {
    throw new WorkBlockerError(getIssueExecuteForbiddenMessage(user), 403);
  }

  if (!isBlockerEligibleStatus(issue.status)) {
    throw new WorkBlockerError(
      'Work blockers can only be updated on active tickets before verification.',
      400
    );
  }

  const now = new Date();
  const cleanEta = payload.etaNote?.trim() || null;

  if (!payload.reason) {
    await prisma.$transaction(async (tx) => {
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
            })
          ),
          ipAddress: getClientIp(req),
          userAgent: req.headers.get('user-agent'),
        },
      });
    });

    if (issue.authorId) {
      await createNotification(
        issue.authorId,
        `Work blocker cleared on "${issue.title}" — repair work can resume.`,
        issueId
      ).catch((err) => console.warn('Blocker clear notification skipped:', err));
    }

    return null;
  }

  const meta = getWorkBlockerMeta(payload.reason);

  const createdLog = await prisma.$transaction(async (tx) => {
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
          })
        ),
        ipAddress: getClientIp(req),
        userAgent: req.headers.get('user-agent'),
      },
      include: {
        actor: { select: { id: true, name: true } },
      },
    });
  });

  const etaSuffix = cleanEta ? ` (ETA: ${cleanEta})` : '';

  if (issue.authorId) {
    await createNotification(
      issue.authorId,
      `Update on "${issue.title}": ${meta.label}${etaSuffix}.`,
      issueId
    ).catch((err) => console.warn('Student blocker notification skipped:', err));
  }

  if (issue.assignedDepartmentId && !user.isManager) {
    await notifyDepartmentManagers(
      issue.assignedDepartmentId,
      `Blocker flagged on "${issue.title}" by ${user.name || 'Technician'}: ${meta.label}${etaSuffix}.`,
      issueId
    ).catch((err) => console.warn('Manager blocker notification skipped:', err));
  } else if (!issue.assignedDepartmentId) {
    await notifyAdmins(
      `Blocker flagged on "${issue.title}": ${meta.label}${etaSuffix}.`,
      issueId
    ).catch((err) => console.warn('Admin blocker notification skipped:', err));
  }

  return parseBlockerFromAuditLog(createdLog);
}

export async function clearBlockerOnTerminalTransition(
  issueId: string,
  nextStatus: string,
  title: string,
  user: AuthenticatedUser,
  req: Request
): Promise<void> {
  if (isBlockerEligibleStatus(nextStatus)) return;
  try {
    const existing = await getLatestBlockerForIssue(issueId, 'IN_PROGRESS');
    if (!existing) return;

    await prisma.auditLog.create({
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
          })
        ),
        ipAddress: getClientIp(req),
        userAgent: req.headers.get('user-agent'),
      },
    });
  } catch (err) {
    console.warn('Auto-clear blocker skipped:', err);
  }
}
