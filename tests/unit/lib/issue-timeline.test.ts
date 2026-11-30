import { describe, expect, it } from 'vitest';
import { formatIssueAuditLogsToWorkLogs } from '@/features/issues/utils/issue-timeline';

describe('formatIssueAuditLogsToWorkLogs', () => {
  const sampleLogs = [
    {
      id: 'log-1',
      action: 'routing.rule.auto_assign',
      createdAt: new Date('2026-11-28T10:00:00.000Z'),
      metadata: { departmentName: 'Electrical Operations' },
      actor: { id: 'admin-1', name: 'System Admin', role: 'ADMIN' },
    },
    {
      id: 'log-2',
      action: 'staff.issue.blocker.set',
      createdAt: new Date('2026-11-28T11:00:00.000Z'),
      metadata: { reasonLabel: 'Waiting on breaker part' },
      actor: { id: 'tech-1', name: 'Alex Technician', role: 'STAFF' },
    },
    {
      id: 'log-3',
      action: 'admin.issue.delete',
      createdAt: new Date('2026-11-28T12:00:00.000Z'),
      metadata: {},
      actor: { id: 'admin-1', name: 'System Admin', role: 'ADMIN' },
    },
  ];

  it('includes internal details and actor names for staff and admin viewers', () => {
    const entries = formatIssueAuditLogsToWorkLogs(sampleLogs, { includeInternal: true });
    expect(entries).toHaveLength(3);
    expect(entries[0].message).toContain('Auto-routed to Electrical Operations');
    expect(entries[1].message).toBe('Work paused (Waiting on breaker part)');
    expect(entries[1].staff.name).toBe('Alex Technician');
  });

  it('redacts staff identities and internal actions for student viewers', () => {
    const entries = formatIssueAuditLogsToWorkLogs(sampleLogs, { includeInternal: false });
    expect(entries).toHaveLength(2);
    expect(entries[1].message).toBe('Department flagged a temporary repair dependency');
    expect(entries[1].staff.name).toBe('Operations Team');
  });

  it('formats student.issue.update entries cleanly with updated field list', () => {
    const entries = formatIssueAuditLogsToWorkLogs(
      [
        {
          id: 'log-student-edit',
          action: 'student.issue.update',
          createdAt: new Date('2026-11-28T13:00:00.000Z'),
          metadata: { changedFields: ['title', 'location'] },
          actor: { id: 'stu-1', name: 'Alex Student', role: 'STUDENT' },
        },
      ],
      { includeInternal: false }
    );

    expect(entries).toHaveLength(1);
    expect(entries[0].message).toBe('Reporter updated report details (title, location)');
  });
});
