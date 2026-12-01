import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminService } from '@/features/admin/services/admin.service';

const {
  mockIssueCount,
  mockIssueAggregate,
  mockIssueFindMany,
  mockUserCount,
  mockDepartmentFindMany,
  mockQueryRaw,
  mockCampusAdvisoryCount,
  mockAuditLogFindMany,
} = vi.hoisted(() => ({
  mockIssueCount: vi.fn(),
  mockIssueAggregate: vi.fn(),
  mockIssueFindMany: vi.fn(),
  mockUserCount: vi.fn(),
  mockDepartmentFindMany: vi.fn(),
  mockQueryRaw: vi.fn(),
  mockCampusAdvisoryCount: vi.fn(),
  mockAuditLogFindMany: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      count: mockIssueCount,
      aggregate: mockIssueAggregate,
      findMany: mockIssueFindMany,
    },
    user: {
      count: mockUserCount,
    },
    department: {
      findMany: mockDepartmentFindMany,
    },
    campusAdvisory: {
      count: mockCampusAdvisoryCount,
    },
    auditLog: {
      findMany: mockAuditLogFindMany,
    },
    $queryRaw: mockQueryRaw,
  },
}));

describe('AdminService.getPlatformStats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIssueCount
      .mockResolvedValueOnce(100)
      .mockResolvedValueOnce(60)
      .mockResolvedValueOnce(40)
      .mockResolvedValueOnce(12);
    mockUserCount.mockResolvedValue(18);
    mockDepartmentFindMany.mockResolvedValue([
      { id: 'd1', name: 'Electrical Services', _count: { issues: 5 } },
    ]);
    mockQueryRaw
      .mockResolvedValueOnce([{ departmentId: 'd1', avgResolutionMs: 1000 * 60 * 60 * 6 }])
      .mockResolvedValueOnce([{ avgResolutionMs: 1000 * 60 * 60 * 8 }]);
    mockIssueAggregate.mockResolvedValue({ _sum: { rating: 45 }, _count: { rating: 10 } });
    mockCampusAdvisoryCount.mockResolvedValue(9);
    mockAuditLogFindMany.mockResolvedValue([
      {
        action: 'admin.advisory.create',
        targetType: 'CampusAdvisory',
        createdAt: new Date('2026-12-01T10:00:00.000Z'),
      },
    ]);
    mockIssueFindMany.mockResolvedValue([]);
  });

  it('fetches live stats without stale module cache, filters active staff, and uses CampusAdvisory + AuditLog', async () => {
    const first = await AdminService.getPlatformStats();

    expect(first.platformStats).toEqual({
      totalIssues: 100,
      resolvedIssues: 60,
      departments: 1,
      activeStaff: 18,
      announcementsSent: 9,
    });
    expect(first.health).toEqual({
      openIssues: 40,
      criticalIssues: 12,
      avgResolution: '8h',
      studentSatisfaction: '90%',
    });
    expect(first.departmentOversight).toEqual([
      {
        id: 'd1',
        name: 'Electrical Services',
        icon: '⚡',
        openIssues: 5,
        avgResolution: '6h',
      },
    ]);
    expect(first.recentActivity).toHaveLength(1);
    expect(first.recentActivity[0].text).toBe('admin.advisory.create (CampusAdvisory)');

    expect(mockUserCount).toHaveBeenCalledWith({
      where: { role: { in: ['STAFF', 'ADMIN'] }, isActive: true },
    });
    expect(mockCampusAdvisoryCount).toHaveBeenCalledTimes(1);

    // Second call must hit DB live rather than returning a cached snapshot
    mockIssueCount.mockReset();
    mockIssueCount
      .mockResolvedValueOnce(105)
      .mockResolvedValueOnce(64)
      .mockResolvedValueOnce(41)
      .mockResolvedValueOnce(13);
    mockUserCount.mockResolvedValue(19);
    mockQueryRaw.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    mockCampusAdvisoryCount.mockResolvedValue(10);

    const second = await AdminService.getPlatformStats();
    expect(second.platformStats.totalIssues).toBe(105);
    expect(second.platformStats.activeStaff).toBe(19);
    expect(second.platformStats.announcementsSent).toBe(10);
  });
});
