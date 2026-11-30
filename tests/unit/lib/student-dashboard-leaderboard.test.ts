import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  issueCount: vi.fn(),
  issueGroupBy: vi.fn(),
  issueFindMany: vi.fn(),
  upvoteCount: vi.fn(),
  upvoteGroupBy: vi.fn(),
  userFindMany: vi.fn(),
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
      groupBy: mocks.upvoteGroupBy,
    },
    user: {
      findMany: mocks.userFindMany,
    },
  },
}));

import { DashboardService } from '@/features/dashboard/services/dashboard.service';

describe('DashboardService.getStudentOverview leaderboard ranking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.issueCount.mockResolvedValue(0);
    mocks.upvoteCount.mockResolvedValue(0);
    mocks.issueFindMany.mockResolvedValue([]);
  });

  it('ranks the current student accurately when >50 student contributors exist (does not return Unranked)', async () => {
    const currentStudentId = 'stu-060';

    // Simulate 60 active student contributors where stu-060 appears last in DB order
    // yet has the highest impact score, and stu-055 sits outside the top 50 in DB order.
    const contributorGroups = Array.from({ length: 60 }, (_, idx) => {
      const id = `stu-${String(idx + 1).padStart(3, '0')}`;
      return {
        authorId: id,
        status: id === currentStudentId ? 'RESOLVED' : 'REPORTED',
        _count: {
          _all: id === currentStudentId ? 5 : 1,
          rating: id === currentStudentId ? 3 : 0,
        },
        _sum: {
          affectedStudentsCount: id === currentStudentId ? 50 : 60 - idx,
        },
        _max: {
          affectedStudentsCount: id === currentStudentId ? 25 : 60 - idx,
        },
      };
    });

    mocks.issueGroupBy.mockImplementation(async (args: { by?: string[] }) => {
      if (args.by?.includes('authorId')) {
        return contributorGroups;
      }
      return [];
    });

    mocks.upvoteGroupBy.mockResolvedValue([
      { userId: currentStudentId, _count: { _all: 5 } },
    ]);

    mocks.userFindMany.mockResolvedValue([
      { id: 'stu-060', name: 'Nadia Student' },
      { id: 'stu-001', name: 'Abebe Kebede' },
      { id: 'stu-002', name: 'Sara Tadesse' },
      { id: 'stu-003', name: 'John Doe' },
      { id: 'stu-004', name: 'Mina Ali' },
    ]);

    const result = await DashboardService.getStudentOverview(currentStudentId);

    expect(result.impactSummary.rank).toBe(1);
    expect(result.leaderboard).toHaveLength(5);
    expect(result.leaderboard[0]).toMatchObject({
      rank: 1,
      id: 'stu-060',
      displayName: 'Nadia S.',
      isCurrentUser: true,
    });

    // Only fetches user display names for the top 5 ranked contributors (no take: 50 user scan)
    expect(mocks.userFindMany).toHaveBeenCalledTimes(1);
    expect(mocks.userFindMany).toHaveBeenCalledWith({
      where: { id: { in: ['stu-060', 'stu-001', 'stu-002', 'stu-003', 'stu-004'] } },
      select: { id: true, name: true },
    });
  });

  it('assigns exact rank >50 when student sits outside the top 50 contributors', async () => {
    const contributorGroups = Array.from({ length: 60 }, (_, idx) => ({
      authorId: `stu-${String(idx + 1).padStart(3, '0')}`,
      status: 'REPORTED',
      _count: { _all: 1, rating: 0 },
      _sum: { affectedStudentsCount: 60 - idx },
      _max: { affectedStudentsCount: 60 - idx },
    }));

    mocks.issueGroupBy.mockImplementation(async (args: { by?: string[] }) => {
      if (args.by?.includes('authorId')) {
        return contributorGroups;
      }
      return [];
    });
    mocks.upvoteGroupBy.mockResolvedValue([]);
    mocks.userFindMany.mockResolvedValue([
      { id: 'stu-001', name: 'Top One' },
      { id: 'stu-002', name: 'Top Two' },
      { id: 'stu-003', name: 'Top Three' },
      { id: 'stu-004', name: 'Top Four' },
      { id: 'stu-005', name: 'Top Five' },
    ]);

    const result = await DashboardService.getStudentOverview('stu-057');

    expect(result.impactSummary.rank).toBe(57);
  });
});
