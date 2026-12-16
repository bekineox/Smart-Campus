import { hasPermission } from './permissions.js';
import type { AuthenticatedUser } from './types.js';

export const CLAIMABLE_POOL_STATUSES = ['REPORTED', 'ASSIGNED'] as const;
export const CLAIMABLE_POOL_PRIORITIES = ['LOW', 'MEDIUM'] as const;

export type IssueAccessShape = {
  authorId?: string | null;
  assignedDepartmentId?: string | null;
  assignedStaffId?: string | null;
  assignedStaff?: { id?: string | null } | null;
  helpers?: Array<{ userId: string }>;
  status?: string | null;
  priority?: string | null;
};

export function isPoolClaimableTicket(
  issue: Pick<IssueAccessShape, 'assignedStaffId' | 'assignedStaff' | 'status' | 'priority'>,
): boolean {
  if (issue.assignedStaffId || issue.assignedStaff?.id) return false;
  const status = (issue.status ?? '').toUpperCase();
  if (status !== 'REPORTED' && status !== 'ASSIGNED') return false;
  const priority = (issue.priority ?? 'MEDIUM').toUpperCase();
  return priority === 'LOW' || priority === 'MEDIUM';
}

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

export function canExecuteIssueWork(user: AuthenticatedUser, issue: IssueAccessShape): boolean {
  if (canUpdateIssue(user, issue)) return true;
  return user.role === 'STAFF' && isHelperOnIssue(user, issue);
}

export function canViewIssue(user: AuthenticatedUser, issue: IssueAccessShape): boolean {
  if (user.role === 'ADMIN' || user.role === 'STUDENT') return true;
  if (canExecuteIssueWork(user, issue)) return true;
  return canClaimIssue(user, issue);
}

export function canAccessIssueWorkspace(user: Pick<AuthenticatedUser, 'role'>): boolean {
  return (
    hasPermission(user.role, 'issues:view-all') ||
    hasPermission(user.role, 'issues:view-assigned') ||
    hasPermission(user.role, 'issues:view-own')
  );
}

export function canClaimIssue(user: AuthenticatedUser, issue: IssueAccessShape): boolean {
  if (user.role !== 'STAFF' || user.isManager) return false;
  if (!user.departmentId || issue.assignedDepartmentId !== user.departmentId) return false;
  return isPoolClaimableTicket(issue);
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

export function getIssueExecuteForbiddenMessage(user: AuthenticatedUser) {
  if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
    return 'Only department staff and admins can update issue work progress.';
  }
  if (user.role === 'STAFF' && user.isManager) {
    return 'Managers can only update issues assigned to their department or directly to them.';
  }
  return 'Only the assigned lead technician, assisting crew, or a department manager can perform work on this issue.';
}

export function canViewInternalIssueData(user: AuthenticatedUser, issue: IssueAccessShape): boolean {
  return canExecuteIssueWork(user, issue);
}

export function canStudentEditIssue(
  user: { id: string; role: string },
  issue: Pick<IssueAccessShape, 'authorId' | 'status'>,
): boolean {
  return user.role === 'STUDENT' && Boolean(issue.authorId) && issue.authorId === user.id && issue.status === 'REPORTED';
}

export function canStudentWithdrawIssue(
  user: { id: string; role: string },
  issue: Pick<IssueAccessShape, 'authorId' | 'status'>,
): boolean {
  return canStudentEditIssue(user, issue);
}
