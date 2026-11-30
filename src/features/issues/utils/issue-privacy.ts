import type { AuthenticatedUser } from '@/lib/auth';

/**
 * Only staff and admins can see participant email addresses on issues and comments.
 * Student callers only receive display names/ids/roles to protect user privacy.
 */
export function canViewParticipantEmails(user: Pick<AuthenticatedUser, 'role'>): boolean {
  return user.role === 'ADMIN' || user.role === 'STAFF';
}

export function omitEmail<T extends Record<string, unknown> | null | undefined>(
  record: T,
  includeEmail: boolean
): T {
  if (includeEmail || !record || typeof record !== 'object') {
    return record;
  }
  const rest = { ...record };
  delete rest.email;
  return rest as T;
}

export function sanitizeIssueParticipants<
  T extends {
    author?: Record<string, unknown> | null;
    assignedStaff?: Record<string, unknown> | null;
    helpers?: Array<{ user?: Record<string, unknown> | null; [k: string]: unknown }>;
    comments?: Array<{ author?: Record<string, unknown> | null; [k: string]: unknown }>;
  }
>(issue: T, includeEmail: boolean): T {
  if (includeEmail) return issue;

  return {
    ...issue,
    ...(issue.author !== undefined ? { author: omitEmail(issue.author, false) } : {}),
    ...(issue.assignedStaff !== undefined
      ? { assignedStaff: omitEmail(issue.assignedStaff, false) }
      : {}),
    ...(Array.isArray(issue.helpers)
      ? {
          helpers: issue.helpers.map((h) => ({
            ...h,
            user: h.user ? omitEmail(h.user, false) : h.user,
          })),
        }
      : {}),
    ...(Array.isArray(issue.comments)
      ? {
          comments: issue.comments.map((c) => ({
            ...c,
            author: c.author ? omitEmail(c.author, false) : c.author,
          })),
        }
      : {}),
  };
}
