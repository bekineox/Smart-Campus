import { Injectable } from '@nestjs/common';
import {
  formatMentionHandle,
  resolveMentionedParticipants,
  type MentionCandidate,
  type MentionCandidateWithEmail,
} from '@smart-campus/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

export interface IssueCommentContext {
  id: string;
  title?: string | null;
  authorId?: string | null;
  assignedDepartmentId?: string | null;
  assignedStaffId?: string | null;
  author?: { id?: string; name?: string | null; email?: string | null; role?: string | null } | null;
  assignedStaff?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
  helpers?: Array<{
    userId: string;
    user?: { id?: string; name?: string | null; email?: string | null; role?: string | null } | null;
  }>;
}

function truncatePreview(text: string, maxLen = 110): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '[Image attachment]';
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

@Injectable()
export class CommentCollaborationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async collectIssueParticipants(
    issue: IssueCommentContext,
    options: { includeStudents: boolean; includeDepartmentStaff: boolean; includeAdmins: boolean },
  ): Promise<MentionCandidateWithEmail[]> {
    const map = new Map<string, MentionCandidateWithEmail>();

    const addCandidate = (
      candidate:
        | {
            id?: string | null;
            name?: string | null;
            email?: string | null;
            role?: string | null;
          }
        | null
        | undefined,
    ) => {
      if (!candidate?.id || !candidate.name) return;
      const role = candidate.role || 'STUDENT';
      if (!options.includeStudents && role === 'STUDENT') return;
      if (!map.has(candidate.id)) {
        map.set(candidate.id, {
          id: candidate.id,
          name: candidate.name,
          email: candidate.email ?? null,
          role,
        });
      }
    };

    if (issue.author) {
      addCandidate({
        id: issue.author.id ?? issue.authorId,
        name: issue.author.name,
        email: issue.author.email,
        role: issue.author.role ?? 'STUDENT',
      });
    }

    if (issue.assignedStaff) {
      addCandidate({
        id: issue.assignedStaff.id ?? issue.assignedStaffId,
        name: issue.assignedStaff.name,
        email: issue.assignedStaff.email,
        role: issue.assignedStaff.role ?? 'STAFF',
      });
    }

    for (const helper of issue.helpers ?? []) {
      if (helper.user) {
        addCandidate({
          id: helper.user.id ?? helper.userId,
          name: helper.user.name,
          email: helper.user.email,
          role: helper.user.role ?? 'STAFF',
        });
      }
    }

    const queries: Array<
      Promise<Array<{ id: string; name: string; email?: string | null; role: string }>>
    > = [];

    if (issue.assignedDepartmentId) {
      queries.push(
        this.prisma.user
          .findMany({
            where: {
              role: 'STAFF',
              isActive: true,
              departmentId: issue.assignedDepartmentId,
              ...(options.includeDepartmentStaff ? {} : { isManager: true }),
            },
            select: { id: true, name: true, email: true, role: true },
            take: 25,
          })
          .catch(() => []),
      );
    }

    if (options.includeAdmins) {
      queries.push(
        this.prisma.user
          .findMany({
            where: { role: 'ADMIN', isActive: true },
            select: { id: true, name: true, email: true, role: true },
            take: 15,
          })
          .catch(() => []),
      );
    }

    const results = await Promise.all(queries);
    for (const rows of results) {
      for (const row of Array.isArray(rows) ? rows : []) {
        addCandidate(row);
      }
    }

    const priorAuthors = await this.prisma.comment
      .findMany({
        where: {
          issueId: issue.id,
          ...(options.includeStudents ? { isInternal: false } : {}),
        },
        select: {
          author: { select: { id: true, name: true, email: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 30,
      })
      .catch(() => []);

    for (const row of Array.isArray(priorAuthors) ? priorAuthors : []) {
      addCandidate(row.author);
    }

    return Array.from(map.values());
  }

  async getIssueMentionCandidates(
    issue: IssueCommentContext,
    viewer: { id: string; role: string },
    canViewInternal: boolean,
  ): Promise<MentionCandidate[]> {
    const candidates = await this.collectIssueParticipants(issue, {
      includeStudents: true,
      includeDepartmentStaff: canViewInternal,
      includeAdmins: canViewInternal || viewer.role === 'STAFF' || viewer.role === 'ADMIN',
    });

    return candidates
      .filter((c) => c.id !== viewer.id)
      .map((c) => ({
        id: c.id,
        name: c.name,
        handle: formatMentionHandle(c.name),
        role: c.role,
      }));
  }

  async notifyIssueCommentStakeholders(params: {
    issue: IssueCommentContext;
    commentContent: string;
    isInternal: boolean;
    actor: { id: string; name: string; role: string };
  }) {
    const { issue, commentContent, isInternal, actor } = params;
    const issueTitle = issue.title?.trim() || 'Campus Issue';
    const preview = truncatePreview(commentContent);

    const candidates = await this.collectIssueParticipants(issue, {
      includeStudents: !isInternal,
      includeDepartmentStaff: true,
      includeAdmins: true,
    });

    const eligibleCandidates = candidates.filter((c) => c.id !== actor.id);
    const mentionedUsers = resolveMentionedParticipants(commentContent, eligibleCandidates);

    const notifiedUserIds = new Set<string>([actor.id]);
    const tasks: Array<Promise<unknown>> = [];

    const sendOnce = (userId: string | null | undefined, message: string) => {
      if (!userId || notifiedUserIds.has(userId)) return;
      notifiedUserIds.add(userId);
      tasks.push(
        this.notifications.createNotification(userId, message, issue.id, 'COMMENT_MENTION'),
      );
    };

    for (const target of mentionedUsers) {
      if (isInternal && target.role === 'STUDENT') continue;
      const mentionMsg = isInternal
        ? `${actor.name} mentioned you in an internal note on "${issueTitle}": "${preview}"`
        : `${actor.name} mentioned you on "${issueTitle}": "${preview}"`;
      sendOnce(target.id, mentionMsg);
    }

    if (isInternal) {
      const internalMsg = `New internal note from ${actor.name} on "${issueTitle}": "${preview}"`;
      sendOnce(issue.assignedStaffId, internalMsg);
      for (const helper of issue.helpers ?? []) {
        sendOnce(helper.userId, internalMsg);
      }
      const managerCandidates = eligibleCandidates.filter(
        (c) => c.role === 'STAFF' && c.id !== issue.assignedStaffId,
      );
      if (managerCandidates.length === 0 && issue.assignedDepartmentId) {
        tasks.push(
          this.notifications.notifyDepartmentManagers(
            issue.assignedDepartmentId,
            internalMsg,
            issue.id,
            'COMMENT_MENTION',
          ),
        );
      }
    } else {
      const replyMsg = `New comment from ${actor.name} on "${issueTitle}": "${preview}"`;

      if (issue.authorId && issue.authorId !== actor.id) {
        sendOnce(issue.authorId, replyMsg);
      }

      sendOnce(issue.assignedStaffId, replyMsg);
      for (const helper of issue.helpers ?? []) {
        sendOnce(helper.userId, replyMsg);
      }

      if (actor.role === 'STUDENT' || !issue.assignedStaffId) {
        if (issue.assignedDepartmentId) {
          const managers = await this.prisma.user
            .findMany({
              where: {
                role: 'STAFF',
                isActive: true,
                isManager: true,
                departmentId: issue.assignedDepartmentId,
              },
              select: { id: true },
            })
            .catch(() => []);
          for (const mgr of managers) {
            sendOnce(mgr.id, replyMsg);
          }
        } else if (actor.role === 'STUDENT' && !issue.assignedStaffId) {
          const adminCandidates = eligibleCandidates.filter((c) => c.role === 'ADMIN');
          for (const admin of adminCandidates) {
            sendOnce(admin.id, replyMsg);
          }
        }
      }
    }

    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  }
}
