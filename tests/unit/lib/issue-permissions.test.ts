import { describe, it, expect } from 'vitest';
import {
  canUpdateIssue,
  canViewIssue,
  getIssueUpdateForbiddenMessage,
  canViewInternalIssueData,
} from '@/features/issues/utils/issue-permissions';
import type { AuthenticatedUser } from '@/lib/auth';

describe('issue-permissions', () => {
  const adminUser: AuthenticatedUser = {
    id: 'admin-1',
    email: 'admin@test.com',
    name: 'Admin',
    role: 'ADMIN',
  };

  const studentUser: AuthenticatedUser = {
    id: 'student-1',
    email: 'student@test.com',
    name: 'Student',
    role: 'STUDENT',
  };

  const staffUser: AuthenticatedUser = {
    id: 'staff-1',
    email: 'staff@test.com',
    name: 'Staff',
    role: 'STAFF',
    departmentId: 'dept-1',
    isManager: false,
  };

  const managerUser: AuthenticatedUser = {
    id: 'manager-1',
    email: 'manager@test.com',
    name: 'Manager',
    role: 'STAFF',
    departmentId: 'dept-1',
    isManager: true,
  };

  describe('canUpdateIssue', () => {
    it('allows admin to update any issue', () => {
      expect(canUpdateIssue(adminUser, {})).toBe(true);
    });

    it('denies student to update any issue', () => {
      expect(canUpdateIssue(studentUser, {})).toBe(false);
    });

    it('allows staff to update issue assigned to them', () => {
      expect(canUpdateIssue(staffUser, { assignedStaffId: 'staff-1' })).toBe(true);
    });

    it('denies staff to update issue not assigned to them', () => {
      expect(canUpdateIssue(staffUser, { assignedStaffId: 'staff-2' })).toBe(false);
      expect(canUpdateIssue(staffUser, { assignedStaffId: null })).toBe(false);
      expect(canUpdateIssue(staffUser, { assignedDepartmentId: 'dept-1' })).toBe(false);
    });

    it('allows manager to update issue assigned to their department', () => {
      expect(canUpdateIssue(managerUser, { assignedDepartmentId: 'dept-1' })).toBe(true);
    });

    it('denies manager to update issue assigned to other department', () => {
      expect(canUpdateIssue(managerUser, { assignedDepartmentId: 'dept-2' })).toBe(false);
      expect(canUpdateIssue(managerUser, { assignedDepartmentId: null })).toBe(false);
    });

    it('allows manager to update issue assigned to them', () => {
      expect(canUpdateIssue(managerUser, { assignedStaffId: 'manager-1', assignedDepartmentId: 'dept-2' })).toBe(true);
    });
  });

  describe('canViewIssue', () => {
    it('allows admin to view any issue', () => {
      expect(canViewIssue(adminUser, {})).toBe(true);
    });

    it('allows student to view any issue', () => {
      expect(canViewIssue(studentUser, {})).toBe(true);
    });

    it('allows staff to view issue they can update', () => {
      expect(canViewIssue(staffUser, { assignedStaffId: 'staff-1' })).toBe(true);
    });

    it('denies staff to view issue they cannot update', () => {
      expect(canViewIssue(staffUser, { assignedStaffId: 'staff-2' })).toBe(false);
    });
  });

  describe('getIssueUpdateForbiddenMessage', () => {
    it('returns message for students', () => {
      expect(getIssueUpdateForbiddenMessage(studentUser)).toBe('Only department staff and admins can update issues.');
    });

    it('returns message for normal staff', () => {
      expect(getIssueUpdateForbiddenMessage(staffUser)).toBe('Staff can only update issues assigned directly to them.');
    });

    it('returns message for manager staff', () => {
      expect(getIssueUpdateForbiddenMessage(managerUser)).toBe('Managers can only update issues assigned to their department or directly to them.');
    });
  });

  describe('canViewInternalIssueData', () => {
    it('allows if can update issue', () => {
      expect(canViewInternalIssueData(adminUser, {})).toBe(true);
      expect(canViewInternalIssueData(staffUser, { assignedStaffId: 'staff-1' })).toBe(true);
    });

    it('denies if cannot update issue', () => {
      expect(canViewInternalIssueData(studentUser, {})).toBe(false);
      expect(canViewInternalIssueData(staffUser, { assignedStaffId: 'staff-2' })).toBe(false);
    });
  });
});
