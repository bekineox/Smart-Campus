import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindUnique: vi.fn(),
  commentFindMany: vi.fn(),
  commentCreate: vi.fn(),
  userFindMany: vi.fn(),
  createNotification: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
  notifyAdmins: vi.fn(),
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
    },
    user: {
      findMany: mocks.userFindMany,
    },
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  createNotification: mocks.createNotification,
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
  notifyAdmins: mocks.notifyAdmins,
}));

import { POST as postComment } from '@/app/api/issues/[id]/comments/route';
import { GET as getMentions } from '@/app/api/issues/[id]/mentions/route';
import { GET as getTyping, POST as postTyping } from '@/app/api/issues/[id]/typing/route';
import { clearTypingStoreForTests } from '@/features/issues/utils/typing-store';

describe('Comment notifications, @mentions, and typing routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearTypingStoreForTests();
    mocks.commentFindMany.mockResolvedValue([]);
    mocks.userFindMany.mockResolvedValue([]);
    mocks.createNotification.mockResolvedValue({});
    mocks.notifyDepartmentManagers.mockResolvedValue([]);
    mocks.notifyAdmins.mockResolvedValue([]);
  });

  it('notifies student reporter when staff posts a public reply and sends mention notification', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'staff-1',
      name: 'Jordan Lee',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      title: 'Broken AC',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'staff-1',
      author: { id: 'stu-1', name: 'Maya Student', email: 'maya@campus.edu', role: 'STUDENT' },
      assignedStaff: { id: 'staff-1', name: 'Jordan Lee', email: 'j@campus.edu', role: 'STAFF' },
      helpers: [{ userId: 'helper-1', user: { id: 'helper-1', name: 'Sam Tech', email: 's@campus.edu', role: 'STAFF' } }],
    });
    mocks.commentCreate.mockResolvedValue({
      id: 'com-1',
      issueId: 'iss-1',
      authorId: 'staff-1',
      content: 'Hi @Maya_Student, on my way with @Sam_Tech.',
      isInternal: false,
    });

    const req = new Request('http://localhost/api/issues/iss-1/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: 'Hi @Maya_Student, on my way with @Sam_Tech.',
        isInternal: false,
      }),
    });

    const res = await postComment(req, { params: Promise.resolve({ id: 'iss-1' }) });
    expect(res.status).toBe(201);

    // Maya gets one direct mention notification (not a duplicate reply notification)
    expect(mocks.createNotification).toHaveBeenCalledWith(
      'stu-1',
      expect.stringContaining('Jordan Lee mentioned you on "Broken AC"'),
      'iss-1'
    );
    expect(mocks.createNotification).toHaveBeenCalledWith(
      'helper-1',
      expect.stringContaining('Jordan Lee mentioned you on "Broken AC"'),
      'iss-1'
    );
    expect(mocks.createNotification).toHaveBeenCalledTimes(2);
  });

  it('never notifies student reporter on internal staff notes even when @mentioned', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'staff-1',
      name: 'Jordan Lee',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      title: 'Broken AC',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'staff-1',
      author: { id: 'stu-1', name: 'Maya Student', email: 'maya@campus.edu', role: 'STUDENT' },
      assignedStaff: { id: 'staff-1', name: 'Jordan Lee', email: 'j@campus.edu', role: 'STAFF' },
      helpers: [{ userId: 'helper-1', user: { id: 'helper-1', name: 'Sam Tech', email: 's@campus.edu', role: 'STAFF' } }],
    });
    mocks.commentCreate.mockResolvedValue({
      id: 'com-2',
      issueId: 'iss-1',
      authorId: 'staff-1',
      content: 'Internal: @Maya_Student is out until 3pm, @Sam_Tech check breaker.',
      isInternal: true,
    });

    const req = new Request('http://localhost/api/issues/iss-1/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: 'Internal: @Maya_Student is out until 3pm, @Sam_Tech check breaker.',
        isInternal: true,
      }),
    });

    const res = await postComment(req, { params: Promise.resolve({ id: 'iss-1' }) });
    expect(res.status).toBe(201);

    expect(mocks.createNotification).not.toHaveBeenCalledWith(
      'stu-1',
      expect.anything(),
      expect.anything()
    );
    expect(mocks.createNotification).toHaveBeenCalledWith(
      'helper-1',
      expect.stringContaining('mentioned you in an internal note'),
      'iss-1'
    );
  });

  it('returns privacy-safe mention candidates without emails on GET /mentions', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', name: 'Maya Student', role: 'STUDENT' });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      title: 'Broken AC',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'staff-1',
      author: { id: 'stu-1', name: 'Maya Student', role: 'STUDENT' },
      assignedStaff: { id: 'staff-1', name: 'Jordan Lee', role: 'STAFF' },
      helpers: [],
    });
    mocks.userFindMany.mockResolvedValue([
      { id: 'mgr-1', name: 'Pat Manager', email: 'pat@campus.edu', role: 'STAFF' },
    ]);

    const res = await getMentions(
      new Request('http://localhost/api/issues/iss-1/mentions'),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.candidates).toEqual([
      { id: 'staff-1', name: 'Jordan Lee', handle: 'Jordan_Lee', role: 'STAFF' },
      { id: 'mgr-1', name: 'Pat Manager', handle: 'Pat_Manager', role: 'STAFF' },
    ]);
    expect(body.candidates[0]).not.toHaveProperty('email');
  });

  it('tracks live typing users and hides internal-note typing from students', async () => {
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'staff-1',
      helpers: [],
    });

    // Staff starts typing an internal note
    mocks.getAuthUser.mockResolvedValueOnce({
      id: 'staff-1',
      name: 'Jordan Lee',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-1',
    });
    const postInternalRes = await postTyping(
      new Request('http://localhost/api/issues/iss-1/typing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isTyping: true, isInternal: true }),
      }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(postInternalRes.status).toBe(200);

    // Student polls typing -> should NOT see internal note typing
    mocks.getAuthUser.mockResolvedValueOnce({
      id: 'stu-1',
      name: 'Maya Student',
      role: 'STUDENT',
    });
    const stuPoll = await getTyping(
      new Request('http://localhost/api/issues/iss-1/typing'),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(await stuPoll.json()).toEqual({ typingUsers: [] });

    // Staff switches to public typing -> Student DOES see Jordan Lee typing
    mocks.getAuthUser.mockResolvedValueOnce({
      id: 'staff-1',
      name: 'Jordan Lee',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-1',
    });
    await postTyping(
      new Request('http://localhost/api/issues/iss-1/typing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isTyping: true, isInternal: false }),
      }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );

    mocks.getAuthUser.mockResolvedValueOnce({
      id: 'stu-1',
      name: 'Maya Student',
      role: 'STUDENT',
    });
    const stuPollPublic = await getTyping(
      new Request('http://localhost/api/issues/iss-1/typing'),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(await stuPollPublic.json()).toEqual({
      typingUsers: [{ userId: 'staff-1', userName: 'Jordan Lee' }],
    });
  });
});
