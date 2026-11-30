import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/issues/[id]/verify/route';
import { NextRequest } from 'next/server';

const {
  getAuthUser,
  prismaFindUnique,
  prismaUpdate,
  prismaCommentCreate,
  createAuditLog,
  createNotification,
  notifyDepartmentManagers,
  notifyAdmins,
} = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  prismaFindUnique: vi.fn(),
  prismaUpdate: vi.fn(),
  prismaCommentCreate: vi.fn(),
  createAuditLog: vi.fn(),
  createNotification: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
  notifyAdmins: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser,
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: prismaFindUnique,
      update: prismaUpdate,
    },
    comment: {
      create: prismaCommentCreate,
    },
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  createNotification,
  notifyDepartmentManagers,
  notifyAdmins,
}));

describe('POST /api/issues/:id/verify', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 500 if an error is thrown in the try block', async () => {
    getAuthUser.mockResolvedValue({
      id: 'user-1',
      role: 'STUDENT',
    });

    prismaFindUnique.mockResolvedValue({
      id: 'issue-1',
      authorId: 'user-1',
      status: 'VERIFICATION',
      description: 'Test description',
    });

    // Mock an error to be thrown inside the try block
    prismaUpdate.mockRejectedValue(new Error('Database error'));

    const req = new NextRequest('http://localhost/api/issues/issue-1/verify', {
      method: 'POST',
      body: JSON.stringify({ resolved: true }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: 'issue-1' }) });

    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data).toEqual({ message: 'Failed to verify issue' });
  });

  it('returns 500 if a non-Error is thrown in the try block', async () => {
    getAuthUser.mockResolvedValue({
      id: 'user-1',
      role: 'STUDENT',
    });

    prismaFindUnique.mockResolvedValue({
      id: 'issue-1',
      authorId: 'user-1',
      status: 'VERIFICATION',
      description: 'Test description',
    });

    // Mock a string to be thrown inside the try block
    prismaUpdate.mockRejectedValue('String error');

    const req = new NextRequest('http://localhost/api/issues/issue-1/verify', {
      method: 'POST',
      body: JSON.stringify({ resolved: true }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: 'issue-1' }) });

    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data).toEqual({ message: 'Failed to verify issue' });
  });

  it('rejects out-of-range rating and empty reopen reason with 400 validation errors', async () => {
    getAuthUser.mockResolvedValue({ id: 'user-1', role: 'STUDENT' });
    prismaFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Leaky sink',
      authorId: 'user-1',
      status: 'VERIFICATION',
      description: 'Original description',
      assignedStaffId: 'staff-1',
      assignedDepartmentId: 'dept-1',
      helpers: [],
    });

    const badRatingReq = new NextRequest('http://localhost/api/issues/issue-1/verify', {
      method: 'POST',
      body: JSON.stringify({ resolved: true, rating: 9 }),
    });
    const badRatingRes = await POST(badRatingReq, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(badRatingRes.status).toBe(400);

    const missingReasonReq = new NextRequest('http://localhost/api/issues/issue-1/verify', {
      method: 'POST',
      body: JSON.stringify({ resolved: false, reason: '   ' }),
    });
    const missingReasonRes = await POST(missingReasonReq, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(missingReasonRes.status).toBe(400);
    expect(prismaUpdate).not.toHaveBeenCalled();
  });

  it('notifies assigned staff, helpers, and department managers when verification is approved', async () => {
    getAuthUser.mockResolvedValue({ id: 'user-1', role: 'STUDENT' });
    prismaFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Broken AC',
      authorId: 'user-1',
      status: 'VERIFICATION',
      description: 'Warm air',
      assignedStaffId: 'staff-1',
      assignedDepartmentId: 'dept-1',
      helpers: [{ userId: 'helper-1' }],
    });
    prismaUpdate.mockResolvedValue({
      id: 'issue-1',
      authorId: 'user-1',
      status: 'RESOLVED',
      rating: 5,
      resolutionFeedback: 'Great fix',
    });

    const req = new NextRequest('http://localhost/api/issues/issue-1/verify', {
      method: 'POST',
      body: JSON.stringify({ resolved: true, rating: 5, feedback: 'Great fix' }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(res.status).toBe(200);

    expect(createNotification).toHaveBeenCalledWith(
      'staff-1',
      'Student verified resolution for "Broken AC" (5/5 rating).',
      'issue-1'
    );
    expect(createNotification).toHaveBeenCalledWith(
      'helper-1',
      'Student verified resolution for "Broken AC" (5/5 rating).',
      'issue-1'
    );
    expect(createNotification).not.toHaveBeenCalledWith('user-1', expect.anything(), expect.anything());
    expect(notifyDepartmentManagers).toHaveBeenCalledWith(
      'dept-1',
      'Student verified resolution for "Broken AC" (5/5 rating).',
      'issue-1'
    );
  });

  it('preserves issue.description, records a public comment, and notifies staff/managers when disputed', async () => {
    getAuthUser.mockResolvedValue({ id: 'user-1', role: 'STUDENT' });
    prismaFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Broken AC',
      authorId: 'user-1',
      status: 'VERIFICATION',
      description: 'Original problem description',
      assignedStaffId: 'staff-1',
      assignedDepartmentId: 'dept-1',
      helpers: [{ userId: 'helper-1' }],
    });
    prismaUpdate.mockResolvedValue({
      id: 'issue-1',
      authorId: 'user-1',
      status: 'IN_PROGRESS',
      description: 'Original problem description',
    });

    const req = new NextRequest('http://localhost/api/issues/issue-1/verify', {
      method: 'POST',
      body: JSON.stringify({ resolved: false, reason: 'Still blowing warm air' }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(res.status).toBe(200);

    // Description must NOT be mutated
    expect(prismaUpdate).toHaveBeenCalledWith({
      where: { id: 'issue-1' },
      data: { status: 'IN_PROGRESS' },
    });

    expect(prismaCommentCreate).toHaveBeenCalledWith({
      data: {
        issueId: 'issue-1',
        authorId: 'user-1',
        isInternal: false,
        content: '[Verification Reopened] Still blowing warm air',
      },
    });

    expect(createNotification).toHaveBeenCalledWith(
      'staff-1',
      'Verification disputed: "Broken AC" was reopened by the reporter (Still blowing warm air).',
      'issue-1'
    );
    expect(createNotification).toHaveBeenCalledWith(
      'helper-1',
      'Verification disputed: "Broken AC" was reopened by the reporter (Still blowing warm air).',
      'issue-1'
    );
    expect(createNotification).not.toHaveBeenCalledWith('user-1', expect.anything(), expect.anything());
    expect(notifyDepartmentManagers).toHaveBeenCalledWith(
      'dept-1',
      'Verification disputed: "Broken AC" was reopened by the reporter (Still blowing warm air).',
      'issue-1'
    );
  });

  it('falls back to notifying admins when a disputed ticket has no assigned staff or department', async () => {
    getAuthUser.mockResolvedValue({ id: 'user-1', role: 'STUDENT' });
    prismaFindUnique.mockResolvedValue({
      id: 'issue-2',
      title: 'Hallway light out',
      authorId: 'user-1',
      status: 'VERIFICATION',
      description: 'Dark corridor',
      assignedStaffId: null,
      assignedDepartmentId: null,
      helpers: [],
    });
    prismaUpdate.mockResolvedValue({ id: 'issue-2', authorId: 'user-1', status: 'IN_PROGRESS' });

    const req = new NextRequest('http://localhost/api/issues/issue-2/verify', {
      method: 'POST',
      body: JSON.stringify({ resolved: false, reason: 'Light still out' }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: 'issue-2' }) });
    expect(res.status).toBe(200);
    expect(notifyAdmins).toHaveBeenCalledWith(
      'Verification disputed: "Hallway light out" was reopened by the reporter (Light still out).',
      'issue-2'
    );
  });
});
