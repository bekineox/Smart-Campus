import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  getClientIp: vi.fn(() => '127.0.0.1'),
  issueFindUnique: vi.fn(),
  issueUpdate: vi.fn(),
  auditLogCreate: vi.fn(),
  createNotification: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
  notifyAdmins: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
  getClientIp: mocks.getClientIp,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: mocks.issueFindUnique,
      update: mocks.issueUpdate,
    },
    auditLog: {
      create: mocks.auditLogCreate,
    },
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        issue: { update: mocks.issueUpdate },
        auditLog: { create: mocks.auditLogCreate },
      }),
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  createNotification: mocks.createNotification,
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
  notifyAdmins: mocks.notifyAdmins,
}));

import { DELETE, PATCH } from '@/app/api/issues/[id]/blocker/route';

const makePatchReq = (body: unknown) =>
  new Request('http://localhost:3000/api/issues/issue-1/blocker', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const makeDeleteReq = () =>
  new Request('http://localhost:3000/api/issues/issue-1/blocker', {
    method: 'DELETE',
  });

const makeParams = () => ({ params: Promise.resolve({ id: 'issue-1' }) });

describe('PATCH & DELETE /api/issues/[id]/blocker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.issueUpdate.mockResolvedValue({ id: 'issue-1' });
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
    mocks.notifyAdmins.mockResolvedValue(undefined);
  });

  it('returns 403 for students', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    const res = await PATCH(makePatchReq({ reason: 'WAITING_PARTS' }), makeParams());
    expect(res.status).toBe(403);
  });

  it('returns 400 when trying to tag a blocker on a RESOLVED issue', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Broken switch',
      status: 'RESOLVED',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
    });

    const res = await PATCH(makePatchReq({ reason: 'WAITING_PARTS' }), makeParams());
    expect(res.status).toBe(400);
  });

  it('tags a structured blocker with ETA note, writes audit log, and notifies student + manager', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Broken switch',
      status: 'IN_PROGRESS',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
    });
    mocks.auditLogCreate.mockResolvedValue({
      action: 'issue.blocker.set',
      targetId: 'issue-1',
      createdAt: new Date('2026-11-27T10:00:00.000Z'),
      actorId: 'tech-1',
      actor: { id: 'tech-1', name: 'Alex Tech' },
      metadata: {
        reason: 'WAITING_PARTS',
        label: 'Waiting for Spare Parts',
        etaNote: 'Parts arriving tomorrow 9 AM',
        setByName: 'Alex Tech',
      },
    });

    const res = await PATCH(
      makePatchReq({
        reason: 'WAITING_PARTS',
        etaNote: 'Parts arriving tomorrow 9 AM',
      }),
      makeParams()
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.blocker).toMatchObject({
      reason: 'WAITING_PARTS',
      label: 'Waiting for Spare Parts',
      etaNote: 'Parts arriving tomorrow 9 AM',
      setByName: 'Alex Tech',
    });
    expect(mocks.createNotification).toHaveBeenCalledWith(
      'stu-1',
      expect.stringContaining('Waiting for Spare Parts'),
      'issue-1'
    );
    expect(mocks.notifyDepartmentManagers).toHaveBeenCalledWith(
      'dept-1',
      expect.stringContaining('Waiting for Spare Parts'),
      'issue-1'
    );
  });

  it('clears blocker on DELETE', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'tech-1',
      name: 'Alex Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Broken switch',
      status: 'IN_PROGRESS',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [],
    });
    mocks.auditLogCreate.mockResolvedValue({});

    const res = await DELETE(makeDeleteReq(), makeParams());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.blocker).toBeNull();
    expect(mocks.auditLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'issue.blocker.cleared',
          targetId: 'issue-1',
        }),
      })
    );
  });

  it('allows assigned assisting crew (helpers) to set and clear blockers', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'helper-1',
      name: 'Helper Tech',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-1',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'issue-1',
      title: 'Broken switch',
      status: 'IN_PROGRESS',
      authorId: 'stu-1',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'tech-1',
      helpers: [{ userId: 'helper-1' }],
    });
    mocks.auditLogCreate.mockResolvedValue({
      action: 'issue.blocker.set',
      targetId: 'issue-1',
      createdAt: new Date('2026-11-27T10:00:00.000Z'),
      actorId: 'helper-1',
      actor: { id: 'helper-1', name: 'Helper Tech' },
      metadata: {
        reason: 'ACCESS_LOCKED',
        label: 'Room / Access Locked',
        etaNote: null,
        setByName: 'Helper Tech',
      },
    });

    const patchRes = await PATCH(makePatchReq({ reason: 'ACCESS_LOCKED' }), makeParams());
    expect(patchRes.status).toBe(200);

    const deleteRes = await DELETE(makeDeleteReq(), makeParams());
    expect(deleteRes.status).toBe(200);
  });
});
