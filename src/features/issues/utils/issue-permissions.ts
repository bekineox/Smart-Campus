import type { AuthenticatedUser } from '@/lib/auth';

export type IssueAccessShape = {
  authorId?: string | null;
  assignedDepartmentId?: string | null;
  assignedStaffId?: string | null;
  helpers?: Array<{ userId: string }>;
  status?: string | null;
  priority?: string | null;
};

export function isHelperOnIssue(
  user: Pick<AuthenticatedUser, 'id'>,
  issue: Pick<IssueAccessShape, 'helpers'>,
): boolean {
  return Boolean(issue.helpers?.some((h) => h.userId === user.id));
}

export function canUpdateIssue(user: AuthenticatedUser, issue: IssueAccessShape): boolean {
  if (user.role === 'ADMIN') return true;
  if (user.role !== 'STAFF') return false;

  if (issue.assignedStaffId === user.id) return true;

  if (user.isManager) {
    return Boolean(user.departmentId && issue.assignedDepartmentId === user.departmentId);
  }

  return false;
}

export function canViewIssue(user: AuthenticatedUser, issue: IssueAccessShape): boolean {
  if (user.role === 'ADMIN' || user.role === 'STUDENT') return true;
  if (canUpdateIssue(user, issue)) return true;
  return user.role === 'STAFF' && isHelperOnIssue(user, issue);
}

export function canClaimIssue(user: AuthenticatedUser, issue: IssueAccessShape): boolean {
  if (user.role !== 'STAFF' || user.isManager) return false;
  if (!user.departmentId || issue.assignedDepartmentId !== user.departmentId) return false;
  if (issue.assignedStaffId) return false;
  const status = issue.status ?? '';
  if (status !== 'REPORTED' && status !== 'ASSIGNED') return false;
  const priority = (issue.priority ?? 'MEDIUM').toUpperCase();
  return priority === 'LOW' || priority === 'MEDIUM';
}

export function getIssueUpdateForbiddenMessage(user: AuthenticatedUser) {
  if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
    return 'Only department staff and admins can update issues.';
  }
  if (user.role === 'STAFF' && user.isManager) {
    return 'Managers can only update issues assigned to their department or directly to them.';
  }
  return 'Only the assigned lead technician or a department manager can update this issue.';
}

export function canViewInternalIssueData(user: AuthenticatedUser, issue: IssueAccessShape): boolean {
  if (canUpdateIssue(user, issue)) return true;
  return user.role === 'STAFF' && isHelperOnIssue(user, issue);
}
