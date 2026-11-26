import type { AuthenticatedUser } from '@/lib/auth';

export type IssueAccessShape = {
  authorId?: string | null;
  assignedDepartmentId?: string | null;
  assignedStaffId?: string | null;
};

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
  return canUpdateIssue(user, issue);
}

export function getIssueUpdateForbiddenMessage(user: AuthenticatedUser) {
  if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
    return 'Only department staff and admins can update issues.';
  }
  if (user.role === 'STAFF' && user.isManager) {
    return 'Managers can only update issues assigned to their department or directly to them.';
  }
  return 'Staff can only update issues assigned directly to them.';
}

export function canViewInternalIssueData(user: AuthenticatedUser, issue: IssueAccessShape): boolean {
  return canUpdateIssue(user, issue);
}
