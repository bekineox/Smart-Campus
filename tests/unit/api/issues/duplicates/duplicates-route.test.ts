import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAuthUser, issueFindMany } = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindMany: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findMany: issueFindMany,
    },
  },
}));

import { GET } from '@/app/api/issues/duplicates/route';

describe('GET /api/issues/duplicates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
  });

  it('returns 401 when unauthenticated and 403 for non-students', async () => {
    getAuthUser.mockResolvedValueOnce(null);
    const unauthRes = await GET(new NextRequest('http://localhost/api/issues/duplicates?title=leak'));
    expect(unauthRes.status).toBe(401);

    getAuthUser.mockResolvedValueOnce({ id: 'staff-1', role: 'STAFF' });
    const forbiddenRes = await GET(new NextRequest('http://localhost/api/issues/duplicates?title=leak'));
    expect(forbiddenRes.status).toBe(403);
  });

  it('selects and returns actual issue status and support metadata for duplicate candidates', async () => {
    issueFindMany.mockResolvedValue([
      {
        id: 'iss-1',
        title: 'Broken AC in Main Library',
        description: 'AC not cooling on 3rd floor study wing',
        status: 'IN_PROGRESS',
        location: 'Main Library, 3rd Floor',
        latitude: 9.0352,
        longitude: 38.7614,
        supportVotesCount: 7,
        affectedStudentsCount: 14,
        upvotes: [{ id: 'upv-1' }],
      },
      {
        id: 'iss-2',
        title: 'Broken AC in Main Library wing',
        description: 'AC unit blowing warm air',
        status: 'VERIFICATION',
        location: 'Main Library, 3rd Floor',
        latitude: null,
        longitude: null,
        supportVotesCount: 2,
        affectedStudentsCount: 3,
        upvotes: [],
      },
    ]);

    const req = new NextRequest(
      'http://localhost/api/issues/duplicates?title=Broken+AC+in+Main+Library&category=electricity&location=Main+Library'
    );
    const res = await GET(req);
    expect(res.status).toBe(200);

    const queryArg = issueFindMany.mock.calls[0]?.[0];
    expect(queryArg.select.status).toBe(true);
    expect(queryArg.where.category).toEqual({ equals: 'ELECTRICITY', mode: 'insensitive' });

    const data = await res.json();
    expect(data).toHaveLength(2);
    expect(data[0]).toMatchObject({
      id: 'iss-1',
      status: 'IN_PROGRESS',
      supportVotesCount: 7,
      affectedStudentsCount: 14,
      hasUpvoted: true,
    });
    expect(data[1]).toMatchObject({
      id: 'iss-2',
      status: 'VERIFICATION',
      supportVotesCount: 2,
      affectedStudentsCount: 3,
      hasUpvoted: false,
    });
  });
});
