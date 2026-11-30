import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindMany: vi.fn(),
  commentFindMany: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findMany: mocks.issueFindMany,
    },
    comment: {
      findMany: mocks.commentFindMany,
    },
  },
}));

import { GET } from '@/app/api/issues/location-history/route';

describe('GET /api/issues/location-history', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    const res = await GET(new Request('http://localhost/api/issues/location-history?location=Lab+204'));
    expect(res.status).toBe(401);
  });

  it('separates active issues and past resolved history for the scanned room', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    mocks.issueFindMany.mockResolvedValue([
      {
        id: 'open-1',
        title: 'Projector lamp burnt out',
        category: 'CLASSROOM',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        location: 'Science Building, Lab 204 [ASSET-SCI-204]',
        latitude: 9.0348,
        longitude: 38.7621,
        supportVotesCount: 4,
        affectedStudentsCount: 15,
        afterImageUrl: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        assignedDepartment: { name: 'AV & Classroom' },
        upvotes: [{ id: 'up-1' }],
      },
      {
        id: 'fixed-1',
        title: 'HDMI cable replaced',
        category: 'CLASSROOM',
        status: 'RESOLVED',
        priority: 'LOW',
        location: 'Science Building, 2nd Floor, Lab 204',
        latitude: 9.0348,
        longitude: 38.7621,
        supportVotesCount: 2,
        affectedStudentsCount: 10,
        afterImageUrl: 'https://res.cloudinary.com/demo/fixed.jpg',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        assignedDepartment: { name: 'AV & Classroom' },
        upvotes: [],
      },
      {
        id: 'other-room',
        title: 'Cafeteria light',
        category: 'CLASSROOM',
        status: 'REPORTED',
        priority: 'LOW',
        location: 'Central Cafeteria',
        latitude: 9.031,
        longitude: 38.755,
        supportVotesCount: 1,
        affectedStudentsCount: 1,
        afterImageUrl: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        assignedDepartment: null,
        upvotes: [],
      },
    ]);

    const res = await GET(
      new Request(
        'http://localhost/api/issues/location-history?building=Science+Building&room=Lab+204&assetId=ASSET-SCI-204'
      )
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.openIssues).toHaveLength(1);
    expect(body.openIssues[0].id).toBe('open-1');
    expect(body.openIssues[0].hasUpvoted).toBe(true);
    expect(body.recentResolved).toHaveLength(1);
    expect(body.recentResolved[0].id).toBe('fixed-1');
    expect(body.totalResolvedAtLocation).toBe(1);
  });

  it('attaches diagnosticSummary to recentResolved items for STAFF callers', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'tech-1', role: 'STAFF' });
    mocks.issueFindMany.mockResolvedValue([
      {
        id: 'fixed-1',
        title: 'Projector power fault',
        category: 'CLASSROOM',
        status: 'RESOLVED',
        priority: 'HIGH',
        location: 'Science Building, Lab 204',
        latitude: 9.0348,
        longitude: 38.7621,
        supportVotesCount: 2,
        affectedStudentsCount: 10,
        afterImageUrl: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        assignedDepartment: { name: 'AV & Classroom' },
        upvotes: [],
      },
    ]);
    mocks.commentFindMany.mockResolvedValue([
      {
        issueId: 'fixed-1',
        content:
          '[Completion Diagnostic]\n• Root Cause: Loose power cable\n• Action Taken: Secured ceiling socket\n• Safety Tested: Verified ✓',
      },
    ]);

    const res = await GET(
      new Request('http://localhost/api/issues/location-history?location=Science+Building+Lab+204')
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.recentResolved[0].diagnosticSummary).toEqual({
      rootCause: 'Loose power cable',
      actionTaken: 'Secured ceiling socket',
      partsUsed: null,
      safetyTested: true,
    });
  });

  it('expands search with targeted building-alias queries and deduplicates matches', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    mocks.issueFindMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: 'older-dorm-open',
          title: 'Shower drain clogged',
          category: 'DORMITORY',
          status: 'ASSIGNED',
          priority: 'MEDIUM',
          location: 'Dormitory Block A · Room 204',
          latitude: null,
          longitude: null,
          supportVotesCount: 3,
          affectedStudentsCount: 6,
          afterImageUrl: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          assignedDepartment: { name: 'Dormitory' },
          upvotes: [],
        },
      ]);

    const res = await GET(
      new Request(
        'http://localhost/api/issues/location-history?building=Dorm+A&room=Room+204'
      )
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(mocks.issueFindMany).toHaveBeenCalledTimes(2);
    expect(mocks.issueFindMany.mock.calls[0]?.[0]?.take).toBe(200);
    expect(mocks.issueFindMany.mock.calls[1]?.[0]?.take).toBe(200);
    expect(mocks.issueFindMany.mock.calls[1]?.[0]?.where?.OR).toEqual(
      expect.arrayContaining([
        { location: { contains: 'dorm a', mode: 'insensitive' } },
        { location: { contains: 'dormitory block a', mode: 'insensitive' } },
      ])
    );
    expect(body.openIssues).toHaveLength(1);
    expect(body.openIssues[0].id).toBe('older-dorm-open');
  });
});
