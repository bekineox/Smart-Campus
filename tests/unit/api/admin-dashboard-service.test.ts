import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardService } from '@/features/dashboard/services/dashboard.service';

const mocks = vi.hoisted(() => ({
  issueCount: vi.fn(),
  upvoteCount: vi.fn(),
  issueGroupBy: vi.fn(),
  issueFindMany: vi.fn(),
  departmentFindMany: vi.fn(),
  auditLogFindMany: vi.fn(),
  slaPolicyFindUnique: vi.fn(),
  queryRaw: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      count: mocks.issueCount,
      groupBy: mocks.issueGroupBy,
      findMany: mocks.issueFindMany,
    },
    upvote: {
      count: mocks.upvoteCount,
    },
    department: {
      findMany: mocks.departmentFindMany,
    },
    auditLog: {
      findMany: mocks.auditLogFindMany,
    },
    slaPolicy: {
      findUnique: mocks.slaPolicyFindUnique,
    },
    $queryRaw: mocks.queryRaw,
  },
}));

describe('DashboardService.getAdminOverview scalability & completeness', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.slaPolicyFindUnique.mockResolvedValue(null);
    mocks.issueCount
      .mockResolvedValueOnce(120) // total
      .mockResolvedValueOnce(9); // overdue via DB query
    mocks.upvoteCount.mockResolvedValue(84);

    // Build 8 distinct departments to verify no .slice(0, 6) truncation
    const depts = Array.from({ length: 8 }, (_, idx) => ({
      id: `dept-${idx + 1}`,
      name: `Department ${idx + 1}`,
      isOperational: true,
    }));
    mocks.departmentFindMany.mockResolvedValue(depts);

    mocks.issueGroupBy
      .mockResolvedValueOnce([{ status: 'RESOLVED', _count: { _all: 80 } }]) // global status
      .mockResolvedValueOnce([{ priority: 'HIGH', _count: { _all: 30 } }]) // global priority
      .mockResolvedValueOnce([{ category: 'ELECTRICITY', _count: { _all: 40 } }]) // global category
      .mockResolvedValueOnce(
        depts.map((d, idx) => ({
          assignedDepartmentId: d.id,
          status: 'RESOLVED',
          _count: { _all: 15 - idx },
        }))
      ) // departmentGroups
      .mockResolvedValueOnce([{ status: 'RESOLVED', _count: { _all: 20 } }]) // 30d status
      .mockResolvedValueOnce([{ category: 'ELECTRICITY', _count: { _all: 20 } }]) // 30d category
      .mockResolvedValueOnce([{ priority: 'HIGH', _count: { _all: 20 } }]); // 30d priority

    mocks.queryRaw
      .mockResolvedValueOnce([{ avgMs: 7_200_000 }]) // global avgMs
      .mockResolvedValueOnce([{ year: 2026, month: 11, day: 1, count: 5 }]) // activityDayRows
      .mockResolvedValueOnce([{ year: 2026, month: 11, count: 12 }]) // trendOpenedRows
      .mockResolvedValueOnce([{ year: 2026, month: 11, count: 8 }]) // trendResolvedRows
      .mockResolvedValueOnce(
        depts.map((d) => ({
          assignedDepartmentId: d.id,
          totalIssues: 10,
          activeIssues: 2,
          resolvedIssues: 8,
          rejectedIssues: 0,
          currentlyOverdueCount: 0,
          slaMetCount: 7,
          slaBreachedCount: 1,
          resolutionHoursSum: 40,
          ratingSum: 25,
          ratedCount: 5,
        }))
      ); // scorecard SQL rows

    // Only bounded take:5 / take:10 lists are fetched via issue.findMany (never full table)
    mocks.issueFindMany.mockResolvedValue([]);
    mocks.auditLogFindMany.mockResolvedValue([]);
  });

  it('uses DB aggregations without unbounded full-table Issue.findMany and returns all 8 departments', async () => {
    const result = await DashboardService.getAdminOverview('30d');

    expect(result.dashboard.total).toBe(120);
    expect(result.dashboard.overdue).toBe(9);
    expect(result.dashboard.averageResolutionTimeMs).toBe(7_200_000);
    expect(result.dashboard.departmentPerformance).toHaveLength(8);
    expect(result.analytics.departmentScorecard).toHaveLength(8);

    // Every issue.findMany call must have an explicit bounded take <= 10
    expect(mocks.issueFindMany).toHaveBeenCalledTimes(4);
    for (const call of mocks.issueFindMany.mock.calls) {
      expect(call[0]?.take).toBeLessThanOrEqual(10);
    }
  });
});
