import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindUnique: vi.fn(),
  issueUpdate: vi.fn(),
  upvoteFindUnique: vi.fn(),
  upvoteCreate: vi.fn(),
  upvoteDelete: vi.fn(),
  issueImpactFindUnique: vi.fn(),
  issueImpactCreate: vi.fn(),
  issueImpactCount: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: mocks.issueFindUnique,
      update: mocks.issueUpdate,
    },
    upvote: {
      findUnique: mocks.upvoteFindUnique,
      create: mocks.upvoteCreate,
      delete: mocks.upvoteDelete,
    },
    issueImpact: {
      findUnique: mocks.issueImpactFindUnique,
      create: mocks.issueImpactCreate,
      count: mocks.issueImpactCount,
    },
    $transaction: mocks.transaction,
  },
}));

import { POST } from '@/app/api/issues/[id]/upvote/route';

describe('POST /api/issues/[id]/upvote', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    mocks.issueFindUnique.mockResolvedValue({ id: 'iss-1' });
    mocks.transaction.mockResolvedValue([]);
    mocks.issueUpdate.mockResolvedValue({
      affectedStudentsCount: 1,
      supportVotesCount: 1,
      impactLevel: 'LOW',
    });
  });

  it('toggles upvote when no body or toggle mode is sent', async () => {
    mocks.upvoteFindUnique.mockResolvedValueOnce(null);
    const addRes = await POST(
      new Request('http://localhost/api/issues/iss-1/upvote', { method: 'POST' }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(addRes.status).toBe(200);
    expect(await addRes.json()).toEqual({ message: 'Upvote added', status: 'added' });

    mocks.upvoteFindUnique.mockResolvedValueOnce({ id: 'up-1' });
    const removeRes = await POST(
      new Request('http://localhost/api/issues/iss-1/upvote', { method: 'POST' }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(removeRes.status).toBe(200);
    expect(await removeRes.json()).toEqual({ message: 'Upvote removed', status: 'removed' });
    expect(mocks.upvoteDelete).toHaveBeenCalledWith({ where: { id: 'up-1' } });
  });

  it('does not remove existing upvote when mode is ensure', async () => {
    mocks.upvoteFindUnique.mockResolvedValue({ id: 'up-1' });

    const res = await POST(
      new Request('http://localhost/api/issues/iss-1/upvote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'ensure' }),
      }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      message: 'Already supported',
      status: 'already_added',
    });
    expect(mocks.upvoteDelete).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('ensures upvote and marks student as affected when markAffected is true', async () => {
    mocks.upvoteFindUnique.mockResolvedValue(null);
    mocks.issueImpactFindUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'imp-1' });
    mocks.issueImpactCreate.mockResolvedValue({ id: 'imp-1' });
    mocks.issueImpactCount.mockResolvedValue(12);
    mocks.issueUpdate.mockResolvedValue({
      affectedStudentsCount: 12,
      supportVotesCount: 3,
      impactLevel: 'MEDIUM',
    });

    const res = await POST(
      new Request('http://localhost/api/issues/iss-1/upvote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'ensure',
          markAffected: true,
          building: 'Dormitory Block A',
          floor: '2',
        }),
      }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );

    expect(res.status).toBe(200);
    expect(mocks.issueImpactCreate).toHaveBeenCalledWith({
      data: {
        issueId: 'iss-1',
        studentId: 'stu-1',
        building: 'Dormitory Block A',
        floor: '2',
      },
    });
    expect(mocks.issueUpdate).toHaveBeenCalledWith({
      where: { id: 'iss-1' },
      data: { affectedStudentsCount: 12, impactLevel: 'MEDIUM' },
      select: {
        affectedStudentsCount: true,
        supportVotesCount: true,
        impactLevel: true,
      },
    });

    const json = await res.json();
    expect(json).toMatchObject({
      status: 'added',
      affectedStatus: 'added',
      affectedStudentsCount: 12,
      impactLevel: 'MEDIUM',
      isAffected: true,
    });
  });

  it('rejects malformed options JSON with 400', async () => {
    const res = await POST(
      new Request('http://localhost/api/issues/iss-1/upvote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'invalid-mode' }),
      }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );

    expect(res.status).toBe(400);
  });
});
