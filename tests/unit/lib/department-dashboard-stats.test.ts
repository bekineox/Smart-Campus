import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  issueCount: vi.fn(),
  issueGroupBy: vi.fn(),
  issueAggregate: vi.fn(),
  issueFindMany: vi.fn(),
  userFindMany: vi.fn(),
  auditLogFindMany: vi.fn(),
  slaPolicyFindUnique: vi.fn(),
  getLatestBlockersForIssues: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      count: mocks.issueCount,
      groupBy: mocks.issueGroupBy,
      aggregate: mocks.issueAggregate,
      findMany: mocks.issueFindMany,
    },
    user: {
      findMany: mocks.userFindMany,
    },
    auditLog: {
      findMany: mocks.auditLogFindMany,
    },
    slaPolicy: {
      findUnique: mocks.slaPolicyFindUnique,
    },
  },
}));

vi.mock('@/features/issues/services/work-blocker.service', () => ({
  getLatestBlockersForIssues: mocks.getLatestBlockersForIssues,
}));

import { DashboardService } from '@/features/dashboard/services/dashboard.service';

describe('DashboardService.getDepartmentOverview scoped campusReported stat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.slaPolicyFindUnique.mockResolvedValue(null);
    mocks.issueCount.mockResolvedValue(0);
    mocks.issueGroupBy.mockResolvedValue([]);
    mocks.issueAggregate.mockResolvedValue({
      _count: { _all: 0, rating: 0 },
      _avg: { rating: null },
    });
    mocks.issueFindMany.mockResolvedValue([]);
    mocks.userFindMany.mockResolvedValue([]);
    mocks.auditLogFindMany.mockResolvedValue([]);
    mocks.getLatestBlockersForIssues.mockResolvedValue(new Map());
  });

  it('scopes campusReported to the manager assignedDepartmentId instead of querying campus-wide', async () => {
    mocks.issueCount.mockImplementation(async ({ where }: { where: Record<string, unknown> }) => {
      if (where.status === 'REPORTED') return 3;
      return 0;
    });

    const result = await DashboardService.getDepartmentOverview({
      id: 'mgr-1',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-elec',
    });

    expect(result.campusReported).toBe(3);

    const reportedCountCall = mocks.issueCount.mock.calls.find(
      ([args]) => args?.where?.status === 'REPORTED'
    );
    expect(reportedCountCall?.[0]?.where).toEqual({
      assignedDepartmentId: 'dept-elec',
      status: 'REPORTED',
    });
  });

  it('scopes campusReported for non-manager technicians to personal tickets plus their department claim pool', async () => {
    mocks.issueCount.mockImplementation(async ({ where }: { where: Record<string, unknown> }) => {
      if (where.status === 'REPORTED') return 2;
      return 0;
    });

    const result = await DashboardService.getDepartmentOverview({
      id: 'tech-1',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-water',
    });

    expect(result.campusReported).toBe(2);

    const reportedCountCall = mocks.issueCount.mock.calls.find(
      ([args]) => args?.where?.status === 'REPORTED'
    );
    expect(reportedCountCall?.[0]?.where).toEqual({
      status: 'REPORTED',
      OR: [
        { assignedStaffId: 'tech-1' },
        { helpers: { some: { userId: 'tech-1' } } },
        {
          assignedDepartmentId: 'dept-water',
          assignedStaffId: null,
          priority: { in: ['LOW', 'MEDIUM'] },
        },
      ],
    });
  });

  it('never leaks other departments when technician has no departmentId', async () => {
    await DashboardService.getDepartmentOverview({
      id: 'tech-2',
      role: 'STAFF',
      isManager: false,
      departmentId: null,
    });

    const reportedCountCall = mocks.issueCount.mock.calls.find(
      ([args]) => args?.where?.status === 'REPORTED'
    );
    expect(reportedCountCall?.[0]?.where).toEqual({
      status: 'REPORTED',
      OR: [
        { assignedStaffId: 'tech-2' },
        { helpers: { some: { userId: 'tech-2' } } },
      ],
    });
  });
});
