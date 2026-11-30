import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  getAuthUser,
  issueFindUnique,
  issueUpdate,
  issueDelete,
  auditLogCreate,
  notificationDeleteMany,
  deleteImagesBulk,
  createAuditLog,
  prismaTransaction,
} = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindUnique: vi.fn(),
  issueUpdate: vi.fn(),
  issueDelete: vi.fn(),
  auditLogCreate: vi.fn(),
  notificationDeleteMany: vi.fn(),
  deleteImagesBulk: vi.fn(),
  createAuditLog: vi.fn(),
  prismaTransaction: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser,
  getClientIp: () => '127.0.0.1',
}));

vi.mock('@/lib/cloudinary', () => ({
  uploadImageBuffer: vi.fn(),
  deleteImage: vi.fn(),
  deleteImagesBulk,
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog,
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  notifyAdmins: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
  createNotification: vi.fn(),
}));

vi.mock('@/features/issues/services/work-blocker.service', () => ({
  getLatestBlockerForIssue: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: issueFindUnique,
      update: issueUpdate,
      delete: issueDelete,
    },
    issueImage: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    issueHelper: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    auditLog: {
      create: auditLogCreate,
    },
    notification: {
      deleteMany: notificationDeleteMany,
    },
    $transaction: prismaTransaction,
  },
}));

import { DELETE, PATCH } from '@/app/api/issues/[id]/route';

const BASE_REPORTED_ISSUE = {
  id: 'issue-1',
  title: 'Typo in Dorm A Lamp',
  description: 'Desk lamp flickers continuously in room 101.',
  category: 'ELECTRICAL',
  status: 'REPORTED',
  priority: 'MEDIUM',
  location: 'Dorm A · Room 101',
  authorId: 'stu-1',
  assignedDepartmentId: null,
  assignedStaffId: null,
  afterImagePublicId: null,
  images: [{ id: 'img-1', public_id: 'pub-1', secure_url: 'https://example.com/1.jpg' }],
  helpers: [],
};

describe('Student edit & withdraw on PATCH/DELETE /api/issues/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notificationDeleteMany.mockResolvedValue({ count: 1 });
    deleteImagesBulk.mockResolvedValue(undefined);
    createAuditLog.mockResolvedValue(undefined);
    prismaTransaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        issue: { update: issueUpdate },
        issueImage: { deleteMany: vi.fn(), createMany: vi.fn() },
        issueHelper: { deleteMany: vi.fn(), createMany: vi.fn() },
        auditLog: { create: auditLogCreate },
      })
    );
  });

  it('returns 401 when unauthenticated', async () => {
    getAuthUser.mockResolvedValue(null);

    const req = new NextRequest('http://localhost/api/issues/issue-1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated Title Here' }),
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(res.status).toBe(401);
  });

  it('allows the reporting student to edit a REPORTED issue and records student.issue.update audit log', async () => {
    getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    issueFindUnique.mockResolvedValue(BASE_REPORTED_ISSUE);
    issueUpdate.mockResolvedValue({
      ...BASE_REPORTED_ISSUE,
      title: 'Fixed Dorm A Lamp Title',
      location: 'Dormitory Block A · Room 102',
      upvotes: [],
      author: { name: 'Student One', email: 's1@example.com' },
      assignedDepartment: null,
      assignedStaff: null,
    });

    const req = new NextRequest('http://localhost/api/issues/issue-1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Fixed Dorm A Lamp Title',
        location: 'Dormitory Block A · Room 102',
      }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.title).toBe('Fixed Dorm A Lamp Title');
    expect(body.location).toBe('Dormitory Block A · Room 102');
    expect(auditLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'stu-1',
          action: 'student.issue.update',
          targetId: 'issue-1',
        }),
      })
    );
  });

  it('rejects students attempting to alter status or assignment fields with 403', async () => {
    getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });

    const req = new NextRequest('http://localhost/api/issues/issue-1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'RESOLVED' }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(res.status).toBe(403);
    expect(issueUpdate).not.toHaveBeenCalled();
  });

  it('blocks non-author students from editing with 403', async () => {
    getAuthUser.mockResolvedValue({ id: 'stu-other', role: 'STUDENT' });
    issueFindUnique.mockResolvedValue(BASE_REPORTED_ISSUE);

    const req = new NextRequest('http://localhost/api/issues/issue-1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Attempted Hijack Edit' }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(res.status).toBe(403);
    expect(issueUpdate).not.toHaveBeenCalled();
  });

  it('blocks student editing with 409 once the issue has moved past REPORTED', async () => {
    getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    issueFindUnique.mockResolvedValue({
      ...BASE_REPORTED_ISSUE,
      status: 'ASSIGNED',
    });

    const req = new NextRequest('http://localhost/api/issues/issue-1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Too Late Edit Title' }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(res.status).toBe(409);
    expect(issueUpdate).not.toHaveBeenCalled();
  });

  it('allows the reporting student to withdraw a REPORTED issue via DELETE with cleanup & audit log', async () => {
    getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    issueFindUnique.mockResolvedValue(BASE_REPORTED_ISSUE);
    issueDelete.mockResolvedValue(BASE_REPORTED_ISSUE);

    const req = new NextRequest('http://localhost/api/issues/issue-1', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Resolved on its own' }),
    });

    const res = await DELETE(req, { params: Promise.resolve({ id: 'issue-1' }) });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.message).toBe('Issue withdrawn successfully');
    expect(deleteImagesBulk).toHaveBeenCalledWith(['pub-1']);
    expect(issueDelete).toHaveBeenCalledWith({ where: { id: 'issue-1' } });
    expect(notificationDeleteMany).toHaveBeenCalledWith({ where: { issueId: 'issue-1' } });
    expect(createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'student.issue.withdraw',
        targetId: 'issue-1',
        metadata: expect.objectContaining({ reason: 'Resolved on its own' }),
      })
    );
  });

  it('rejects withdrawal by another student (403) or when issue is no longer REPORTED (409)', async () => {
    getAuthUser.mockResolvedValue({ id: 'stu-other', role: 'STUDENT' });
    issueFindUnique.mockResolvedValue(BASE_REPORTED_ISSUE);

    const otherRes = await DELETE(
      new NextRequest('http://localhost/api/issues/issue-1', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'issue-1' }) }
    );
    expect(otherRes.status).toBe(403);

    getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    issueFindUnique.mockResolvedValue({ ...BASE_REPORTED_ISSUE, status: 'IN_PROGRESS' });

    const assignedRes = await DELETE(
      new NextRequest('http://localhost/api/issues/issue-1', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'issue-1' }) }
    );
    expect(assignedRes.status).toBe(409);
    expect(issueDelete).not.toHaveBeenCalled();
  });
});
