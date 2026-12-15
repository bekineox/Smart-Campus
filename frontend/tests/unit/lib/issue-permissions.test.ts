import { describe, it, expect } from 'vitest';
import {
  canUpdateIssue,
  canExecuteIssueWork,
  canViewIssue,
  canClaimIssue,
  isHelperOnIssue,
  isPoolClaimableTicket,
  getIssueUpdateForbiddenMessage,
  getIssueExecuteForbiddenMessage,
  canViewInternalIssueData,
} from '@/features/issues/utils/issue-permissions';
import type { AuthenticatedUser } from '@smart-campus/shared';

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

    it('denies staff to update issue where they are only an assisting crew member', () => {
      expect(
        canUpdateIssue(staffUser, {
          assignedStaffId: 'staff-2',
          helpers: [{ userId: 'staff-1' }],
        })
      ).toBe(false);
    });

    it('allows manager to update issue assigned to them', () => {
      expect(canUpdateIssue(managerUser, { assignedStaffId: 'manager-1', assignedDepartmentId: 'dept-2' })).toBe(true);
    });
  });

  describe('canExecuteIssueWork', () => {
    it('allows lead, manager, admin, and assigned assisting crew (helpers)', () => {
      expect(canExecuteIssueWork(adminUser, {})).toBe(true);
      expect(canExecuteIssueWork(managerUser, { assignedDepartmentId: 'dept-1' })).toBe(true);
      expect(canExecuteIssueWork(staffUser, { assignedStaffId: 'staff-1' })).toBe(true);
      expect(
        canExecuteIssueWork(staffUser, {
          assignedStaffId: 'staff-2',
          helpers: [{ userId: 'staff-1' }],
        })
      ).toBe(true);
    });

    it('denies unassigned staff, wrong-dept managers, and students', () => {
      expect(canExecuteIssueWork(studentUser, { helpers: [{ userId: 'student-1' }] })).toBe(false);
      expect(canExecuteIssueWork(staffUser, { assignedStaffId: 'staff-2' })).toBe(false);
      expect(canExecuteIssueWork(managerUser, { assignedDepartmentId: 'dept-2' })).toBe(false);
    });
  });

  describe('isHelperOnIssue', () => {
    it('returns true when user appears in helpers', () => {
      expect(isHelperOnIssue(staffUser, { helpers: [{ userId: 'staff-1' }] })).toBe(true);
    });

    it('returns false when user is absent or helpers undefined', () => {
      expect(isHelperOnIssue(staffUser, { helpers: [{ userId: 'staff-2' }] })).toBe(false);
      expect(isHelperOnIssue(staffUser, {})).toBe(false);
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

    it('allows assisting crew staff to view issue', () => {
      expect(
        canViewIssue(staffUser, {
          assignedStaffId: 'staff-2',
          helpers: [{ userId: 'staff-1' }],
        })
      ).toBe(true);
    });

    it('allows staff to view unassigned LOW or MEDIUM claimable pool tickets in their department', () => {
      expect(
        canViewIssue(staffUser, {
          assignedDepartmentId: 'dept-1',
          assignedStaffId: null,
          status: 'REPORTED',
          priority: 'LOW',
        })
      ).toBe(true);
      expect(
        canViewIssue(staffUser, {
          assignedDepartmentId: 'dept-1',
          assignedStaffId: null,
          status: 'ASSIGNED',
          priority: 'MEDIUM',
        })
      ).toBe(true);
    });

    it('denies staff to view issue they cannot update and are not helping', () => {
      expect(canViewIssue(staffUser, { assignedStaffId: 'staff-2' })).toBe(false);
    });
  });

  describe('isPoolClaimableTicket', () => {
    it('returns true for unassigned REPORTED or ASSIGNED tickets with LOW or MEDIUM priority', () => {
      expect(isPoolClaimableTicket({ assignedStaffId: null, status: 'REPORTED', priority: 'LOW' })).toBe(true);
      expect(isPoolClaimableTicket({ assignedStaffId: null, status: 'ASSIGNED', priority: 'MEDIUM' })).toBe(true);
    });

    it('returns false when assigned, wrong status, or HIGH/CRITICAL priority', () => {
      expect(isPoolClaimableTicket({ assignedStaffId: 'staff-1', status: 'ASSIGNED', priority: 'LOW' })).toBe(false);
      expect(isPoolClaimableTicket({ assignedStaff: { id: 'staff-1' }, status: 'ASSIGNED', priority: 'LOW' })).toBe(false);
      expect(isPoolClaimableTicket({ assignedStaffId: null, status: 'IN_PROGRESS', priority: 'LOW' })).toBe(false);
      expect(isPoolClaimableTicket({ assignedStaffId: null, status: 'ASSIGNED', priority: 'HIGH' })).toBe(false);
    });
  });

  describe('canClaimIssue', () => {
    it('allows non-manager staff to claim unassigned LOW or MEDIUM ticket in REPORTED or ASSIGNED status', () => {
      expect(
        canClaimIssue(staffUser, {
          assignedDepartmentId: 'dept-1',
          assignedStaffId: null,
          status: 'REPORTED',
          priority: 'LOW',
        })
      ).toBe(true);
      expect(
        canClaimIssue(staffUser, {
          assignedDepartmentId: 'dept-1',
          assignedStaffId: null,
          status: 'ASSIGNED',
          priority: 'MEDIUM',
        })
      ).toBe(true);
    });

    it('denies HIGH or CRITICAL priority tickets from self-claim', () => {
      expect(
        canClaimIssue(staffUser, {
          assignedDepartmentId: 'dept-1',
          assignedStaffId: null,
          status: 'REPORTED',
          priority: 'HIGH',
        })
      ).toBe(false);
      expect(
        canClaimIssue(staffUser, {
          assignedDepartmentId: 'dept-1',
          assignedStaffId: null,
          status: 'REPORTED',
          priority: 'CRITICAL',
        })
      ).toBe(false);
    });

    it('denies managers, admins, students, wrong-dept staff, or already assigned tickets', () => {
      expect(
        canClaimIssue(managerUser, {
          assignedDepartmentId: 'dept-1',
          assignedStaffId: null,
          status: 'REPORTED',
          priority: 'LOW',
        })
      ).toBe(false);
      expect(
        canClaimIssue(studentUser, {
          assignedDepartmentId: 'dept-1',
          assignedStaffId: null,
          status: 'REPORTED',
          priority: 'LOW',
        })
      ).toBe(false);
      expect(
        canClaimIssue(staffUser, {
          assignedDepartmentId: 'dept-2',
          assignedStaffId: null,
          status: 'REPORTED',
          priority: 'LOW',
        })
      ).toBe(false);
      expect(
        canClaimIssue(staffUser, {
          assignedDepartmentId: 'dept-1',
          assignedStaffId: 'staff-2',
          status: 'REPORTED',
          priority: 'LOW',
        })
      ).toBe(false);
    });
  });

  describe('getIssueUpdateForbiddenMessage', () => {
    it('returns message for students', () => {
      expect(getIssueUpdateForbiddenMessage(studentUser)).toBe('Only department staff and admins can update issues.');
    });

    it('returns message for normal staff', () => {
      expect(getIssueUpdateForbiddenMessage(staffUser)).toBe('Only the assigned lead technician or a department manager can update this issue.');
    });

    it('returns message for manager staff', () => {
      expect(getIssueUpdateForbiddenMessage(managerUser)).toBe('Managers can only update issues assigned to their department or directly to them.');
    });
  });

  describe('getIssueExecuteForbiddenMessage', () => {
    it('explains lead, assisting crew, and manager access boundaries', () => {
      expect(getIssueExecuteForbiddenMessage(studentUser)).toBe('Only department staff and admins can update issue work progress.');
      expect(getIssueExecuteForbiddenMessage(staffUser)).toBe('Only the assigned lead technician, assisting crew, or a department manager can perform work on this issue.');
      expect(getIssueExecuteForbiddenMessage(managerUser)).toBe('Managers can only update issues assigned to their department or directly to them.');
    });
  });

  describe('canViewInternalIssueData', () => {
    it('allows lead, manager, admin, or assisting crew', () => {
      expect(canViewInternalIssueData(adminUser, {})).toBe(true);
      expect(canViewInternalIssueData(staffUser, { assignedStaffId: 'staff-1' })).toBe(true);
      expect(
        canViewInternalIssueData(staffUser, {
          assignedStaffId: 'staff-2',
          helpers: [{ userId: 'staff-1' }],
        })
      ).toBe(true);
    });

    it('denies if cannot update issue and not helping', () => {
      expect(canViewInternalIssueData(studentUser, {})).toBe(false);
      expect(canViewInternalIssueData(staffUser, { assignedStaffId: 'staff-2' })).toBe(false);
    });
  });
});
