import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindUnique: vi.fn(),
  commentFindMany: vi.fn(),
  commentCreate: vi.fn(),
  commentFindUnique: vi.fn(),
  commentDelete: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: mocks.issueFindUnique,
    },
    comment: {
      findMany: mocks.commentFindMany,
      create: mocks.commentCreate,
      findUnique: mocks.commentFindUnique,
      delete: mocks.commentDelete,
    },
  },
}));

import { POST } from '@/app/api/issues/[id]/comments/route';
import { DELETE } from '@/app/api/issues/[id]/comments/[commentId]/route';

const makePostReq = (body: unknown) =>
  new Request('http://localhost/api/issues/iss-1/comments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('POST & DELETE /api/issues/[id]/comments pool & crew permissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows department technician to post a public question on an unclaimed pool ticket before claiming', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      status: 'ASSIGNED',
      priority: 'LOW',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: null,
      helpers: [],
    });
    mocks.commentCreate.mockResolvedValue({
      id: 'com-1',
      issueId: 'iss-1',
      authorId: 'tech-1',
      content: 'Which floor is the valve on?',
      isInternal: false,
    });

    const res = await POST(
      makePostReq({ content: 'Which floor is the valve on?', isInternal: false }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );

    expect(res.status).toBe(201);
    expect(mocks.commentCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          isInternal: false,
          content: 'Which floor is the valve on?',
        }),
      })
    );
  });

  it('blocks internal staff notes on unclaimed pool tickets prior to claiming with 403', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      status: 'REPORTED',
      priority: 'MEDIUM',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: null,
      helpers: [],
    });

    const res = await POST(
      makePostReq({ content: 'Internal check', isInternal: true }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );

    expect(res.status).toBe(403);
    expect(mocks.commentCreate).not.toHaveBeenCalled();
  });

  it('blocks technicians from commenting on non-pool unassigned HIGH priority tickets', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      status: 'ASSIGNED',
      priority: 'HIGH',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: null,
      helpers: [],
    });

    const res = await POST(
      makePostReq({ content: 'Can I take this?' }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );

    expect(res.status).toBe(403);
  });

  it('allows technician to delete their own public comment on an unclaimed pool ticket', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      status: 'ASSIGNED',
      priority: 'LOW',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: null,
      helpers: [],
    });
    mocks.commentFindUnique.mockResolvedValue({
      id: 'com-1',
      issueId: 'iss-1',
      authorId: 'tech-1',
      isInternal: false,
    });
    mocks.commentDelete.mockResolvedValue({ id: 'com-1' });

    const res = await DELETE(
      new Request('http://localhost/api/issues/iss-1/comments/com-1', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'iss-1', commentId: 'com-1' }) }
    );

    expect(res.status).toBe(200);
    expect(mocks.commentDelete).toHaveBeenCalledWith({ where: { id: 'com-1' } });
  });
});
