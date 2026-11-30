import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAuthUser, issueCount, issueFindMany, getLatestBlockersForIssues } = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueCount: vi.fn(),
  issueFindMany: vi.fn(),
  getLatestBlockersForIssues: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      count: issueCount,
      findMany: issueFindMany,
    },
  },
}));

vi.mock('@/features/issues/services/work-blocker.service', () => ({
  getLatestBlockersForIssues,
}));

import { GET } from '@/app/api/issues/route';

describe('GET /api/issues', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    getLatestBlockersForIssues.mockResolvedValue(new Map());
  });

  it('includes total upvote _count and supportVotesCount while stripping user-filtered upvotes array', async () => {
    issueCount.mockResolvedValue(1);
    issueFindMany.mockResolvedValue([
      {
        id: 'issue-1',
        title: 'Leaky pipe in Dorm A',
        status: 'REPORTED',
        supportVotesCount: 6,
        _count: { upvotes: 6 },
        upvotes: [{ id: 'vote-1' }],
      },
    ]);

    const req = new NextRequest('http://localhost/api/issues?scope=mine');
    const res = await GET(req);
    expect(res.status).toBe(200);

    const findManyCall = issueFindMany.mock.calls[0]?.[0];
    expect(findManyCall.include._count).toEqual({ select: { upvotes: true } });

    const body = await res.json();
    expect(body.data).toHaveLength(1);
    expect(body.data[0].supportVotesCount).toBe(6);
    expect(body.data[0]._count).toEqual({ upvotes: 6 });
    expect(body.data[0].hasUpvoted).toBe(true);
    expect(body.data[0].upvotes).toBeUndefined();
    expect(findManyCall.orderBy).toEqual([{ createdAt: 'desc' }]);
  });

  it('applies deterministic tie-broken orderBy when sorting by supportVotesCount', async () => {
    issueCount.mockResolvedValue(0);
    issueFindMany.mockResolvedValue([]);

    const req = new NextRequest('http://localhost/api/issues?sortBy=supportVotesCount');
    const res = await GET(req);
    expect(res.status).toBe(200);

    const findManyCall = issueFindMany.mock.calls[0]?.[0];
    expect(findManyCall.orderBy).toEqual([{ supportVotesCount: 'desc' }, { createdAt: 'desc' }]);
  });
});
