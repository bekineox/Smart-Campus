import { describe, it, expect } from 'vitest';
import { canViewInternalIssueData, canUpdateIssue } from '@/lib/issue-permissions';
import type { AuthenticatedUser } from '@/lib/auth';
import type { IssueAccessShape } from '@/lib/issue-permissions';

describe('issue-permissions', () => {
  describe('canViewInternalIssueData', () => {
    it('delegates directly to canUpdateIssue and returns the exact same result', () => {
      const testCases: { user: AuthenticatedUser; issue: IssueAccessShape }[] = [
        // ADMIN
        {
          user: { id: 'admin1', email: 'admin@test.com', name: 'Admin', role: 'ADMIN' },
          issue: {}
        },
        // STUDENT
        {
          user: { id: 'student1', email: 'student@test.com', name: 'Student', role: 'STUDENT' },
          issue: { authorId: 'student1' }
        },
        // STAFF assigned directly
        {
          user: { id: 'staff1', email: 'staff@test.com', name: 'Staff', role: 'STAFF' },
          issue: { assignedStaffId: 'staff1' }
        },
        // STAFF not assigned
        {
          user: { id: 'staff1', email: 'staff@test.com', name: 'Staff', role: 'STAFF' },
          issue: { assignedStaffId: 'other-staff' }
        },
        // MANAGER assigned to department
        {
          user: {
            id: 'manager1', email: 'mgr@test.com', name: 'Manager', role: 'STAFF',
            isManager: true, departmentId: 'dept1'
          },
          issue: { assignedDepartmentId: 'dept1' }
        },
        // MANAGER wrong department
        {
          user: {
            id: 'manager1', email: 'mgr@test.com', name: 'Manager', role: 'STAFF',
            isManager: true, departmentId: 'dept1'
          },
          issue: { assignedDepartmentId: 'dept2' }
        }
      ];

      for (const { user, issue } of testCases) {
        expect(canViewInternalIssueData(user, issue)).toBe(canUpdateIssue(user, issue));
      }
    });
  });
});
