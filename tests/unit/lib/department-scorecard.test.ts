import { describe, expect, it } from 'vitest';
import {
  buildDepartmentScorecard,
  formatResolutionDurationHours,
  getRangeStartDate,
} from '@/features/dashboard/utils/department-scorecard';

describe('department-scorecard utils', () => {
  it('computes per-department SLA compliance, resolution speed, overdue count, and ratings', () => {
    const now = new Date('2026-11-27T12:00:00.000Z');
    const departments = [
      { id: 'dept-elec', name: 'Electrical', isOperational: true },
      { id: 'dept-plumb', name: 'Plumbing', isOperational: true },
      { id: 'dept-hvac', name: 'HVAC', isOperational: true },
      { id: 'dept-ops', name: 'Admin Ops', isOperational: false },
    ];

    const issues = [
      // Electrical: 1 resolved within 4h CRITICAL SLA (2h), 1 resolved within 24h HIGH SLA (6h)
      {
        assignedDepartmentId: 'dept-elec',
        status: 'RESOLVED',
        priority: 'CRITICAL',
        createdAt: '2026-11-27T08:00:00.000Z',
        updatedAt: '2026-11-27T10:00:00.000Z',
        rating: 5,
      },
      {
        assignedDepartmentId: 'dept-elec',
        status: 'RESOLVED',
        priority: 'HIGH',
        createdAt: '2026-11-27T02:00:00.000Z',
        updatedAt: '2026-11-27T08:00:00.000Z',
        rating: 4,
      },
      // Electrical: awaiting student verification (should NOT count as active overdue)
      {
        assignedDepartmentId: 'dept-elec',
        status: 'VERIFICATION',
        priority: 'CRITICAL',
        createdAt: '2026-11-26T00:00:00.000Z',
        updatedAt: '2026-11-27T00:00:00.000Z',
        rating: null,
      },
      // Plumbing: 1 resolved late for CRITICAL (10h > 4h), 1 active overdue HIGH (30h > 24h)
      {
        assignedDepartmentId: 'dept-plumb',
        status: 'RESOLVED',
        priority: 'CRITICAL',
        createdAt: '2026-11-26T10:00:00.000Z',
        updatedAt: '2026-11-26T20:00:00.000Z',
        rating: 3,
      },
      {
        assignedDepartmentId: 'dept-plumb',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        createdAt: '2026-11-26T06:00:00.000Z',
        updatedAt: '2026-11-26T06:00:00.000Z',
        rating: null,
      },
      // Unassigned active ticket within SLA
      {
        assignedDepartmentId: null,
        status: 'REPORTED',
        priority: 'MEDIUM',
        createdAt: '2026-11-27T10:00:00.000Z',
        updatedAt: '2026-11-27T10:00:00.000Z',
        rating: null,
      },
    ];

    const scorecard = buildDepartmentScorecard(departments, issues, now);

    expect(scorecard.map((r) => r.departmentName)).toEqual([
      'Electrical',
      'Plumbing',
      'HVAC',
      'Unassigned Queue',
    ]);

    const elec = scorecard[0];
    expect(elec.totalIssues).toBe(3);
    expect(elec.resolvedIssues).toBe(2);
    expect(elec.activeIssues).toBe(1);
    expect(elec.currentlyOverdueCount).toBe(0);
    expect(elec.slaComplianceRate).toBe(100);
    expect(elec.avgResolutionHours).toBe(4);
    expect(elec.avgRating).toBe(4.5);
    expect(elec.ratedCount).toBe(2);

    const plumb = scorecard[1];
    expect(plumb.slaComplianceRate).toBe(0);
    expect(plumb.currentlyOverdueCount).toBe(1);
    expect(plumb.avgResolutionHours).toBe(10);
    expect(plumb.avgRating).toBe(3);

    const hvac = scorecard[2];
    expect(hvac.totalIssues).toBe(0);
    expect(hvac.slaComplianceRate).toBeNull();
    expect(hvac.avgResolutionHours).toBeNull();
    expect(hvac.avgRating).toBeNull();

    const unassigned = scorecard[3];
    expect(unassigned.departmentId).toBeNull();
    expect(unassigned.totalIssues).toBe(1);
  });

  it('calculates range start dates and human-readable durations', () => {
    const now = new Date('2026-11-27T12:00:00.000Z');
    expect(getRangeStartDate('all', now)).toBeNull();
    expect(getRangeStartDate('7d', now)?.toISOString()).toBe('2026-11-20T12:00:00.000Z');
    expect(getRangeStartDate('30d', now)?.toISOString()).toBe('2026-10-28T12:00:00.000Z');

    expect(formatResolutionDurationHours(null)).toBe('—');
    expect(formatResolutionDurationHours(0.5)).toBe('30m');
    expect(formatResolutionDurationHours(6.25)).toBe('6.3h');
    expect(formatResolutionDurationHours(36)).toBe('1.5d');
  });
});
