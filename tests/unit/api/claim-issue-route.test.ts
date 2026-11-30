import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindUnique: vi.fn(),
  issueUpdateMany: vi.fn(),
  issueHelperDeleteMany: vi.fn(),
  createNotification: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: mocks.issueFindUnique,
      updateMany: mocks.issueUpdateMany,
    },
    issueHelper: {
      deleteMany: mocks.issueHelperDeleteMany,
    },
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  createNotification: mocks.createNotification,
}));

import { POST } from '@/app/api/issues/[id]/claim/route';

const makeReq = () => new Request('http://localhost:3000/api/issues/issue-1/claim', { method: 'POST' });
const makeParams = () => ({ params: Promise.resolve({ id: 'issue-1' }) });

describe('POST /api/issues/[id]/claim', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.issueHelperDeleteMany.mockResolvedValue({ count: 0 });
  });

  it('returns 401 when unauthenticated', async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    const res = await POST(makeReq(), makeParams());
    expect(res.status).toBe(401);
  });

  it('returns 403 for department managers', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'mgr-1',
      name: 'Manager',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-1',
    });
    const res = await POST(makeReq(), makeParams());
    expect(res.status).toBe(403);
  });

  it('returns 409 when issue is already assigned', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Dawit',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Fix socket',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-2',
      status: 'ASSIGNED',
      priority: 'LOW',
    });
    const res = await POST(makeReq(), makeParams());
    expect(res.status).toBe(409);
  });

  it('returns 403 for HIGH priority tickets', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Dawit',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Power outage',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: null,
      status: 'REPORTED',
      priority: 'HIGH',
    });
    const res = await POST(makeReq(), makeParams());
    expect(res.status).toBe(403);
  });

  it('returns 409 when atomic claim loses a race condition', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Dawit',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Broken bulb',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: null,
      status: 'REPORTED',
      priority: 'LOW',
    });
    mocks.issueUpdateMany.mockResolvedValue({ count: 0 });

    const res = await POST(makeReq(), makeParams());
    expect(res.status).toBe(409);
  });

  it('atomically claims issue, cleans up helper row, notifies reporter, and returns 200', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Dawit',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique
      .mockResolvedValueOnce({
        id: 'issue-1',
        title: 'Broken bulb',
        authorId: 'stu-1',
        assignedDepartmentId: 'dept-1',
        assignedStaffId: null,
        status: 'REPORTED',
        priority: 'MEDIUM',
      })
      .mockResolvedValueOnce({
        id: 'issue-1',
        title: 'Broken bulb',
        assignedStaffId: 'tech-1',
        status: 'ASSIGNED',
      });
    mocks.issueUpdateMany.mockResolvedValue({ count: 1 });

    const res = await POST(makeReq(), makeParams());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.assignedStaffId).toBe('tech-1');
    expect(mocks.issueHelperDeleteMany).toHaveBeenCalledWith({
      where: { issueId: 'issue-1', userId: 'tech-1' },
    });
    expect(mocks.createNotification).toHaveBeenCalledWith(
      'stu-1',
      expect.stringContaining('Dawit'),
      'issue-1'
    );
  });

  it('allows claiming an unassigned ASSIGNED department ticket with LOW or MEDIUM priority', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Dawit',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique
      .mockResolvedValueOnce({
        id: 'issue-1',
        title: 'Flickering hallway lamp',
        authorId: 'stu-1',
        assignedDepartmentId: 'dept-1',
        assignedStaffId: null,
        status: 'ASSIGNED',
        priority: 'LOW',
      })
      .mockResolvedValueOnce({
        id: 'issue-1',
        title: 'Flickering hallway lamp',
        assignedStaffId: 'tech-1',
        status: 'ASSIGNED',
      });
    mocks.issueUpdateMany.mockResolvedValue({ count: 1 });

    const res = await POST(makeReq(), makeParams());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.assignedStaffId).toBe('tech-1');
  });
});
