import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  userFindFirst: vi.fn(),
  userFindUnique: vi.fn(),
  userCreate: vi.fn(),
  userUpdate: vi.fn(),
  userDelete: vi.fn(),
  userCount: vi.fn(),
  deptFindFirst: vi.fn(),
  refreshTokenUpdateMany: vi.fn(),
  issueCount: vi.fn(),
  issueUpdateMany: vi.fn(),
  issueHelperDeleteMany: vi.fn(),
  preventiveScheduleUpdateMany: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
  transaction: vi.fn(),
  createAuditLog: vi.fn(),
}));

vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('hashed-password'),
  },
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog: mocks.createAuditLog,
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findFirst: mocks.userFindFirst,
      findUnique: mocks.userFindUnique,
      create: mocks.userCreate,
      update: mocks.userUpdate,
      delete: mocks.userDelete,
      count: mocks.userCount,
    },
    department: {
      findFirst: mocks.deptFindFirst,
    },
    refreshToken: {
      updateMany: mocks.refreshTokenUpdateMany,
    },
    issue: {
      count: mocks.issueCount,
      updateMany: mocks.issueUpdateMany,
    },
    issueHelper: {
      deleteMany: mocks.issueHelperDeleteMany,
    },
    preventiveSchedule: {
      updateMany: mocks.preventiveScheduleUpdateMany,
    },
    $transaction: mocks.transaction,
  },
}));

import { POST as onboardUser } from '@/app/api/users/route';
import { PATCH as updateUser, DELETE as deleteUser } from '@/app/api/users/[id]/route';
import { POST as revokeSessions } from '@/app/api/users/[id]/revoke-sessions/route';

const adminUser = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Main Admin',
  email: 'admin@campus.edu',
  role: 'ADMIN' as const,
};

describe('Admin user lifecycle & security endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createAuditLog.mockResolvedValue(null);
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
    mocks.issueCount.mockResolvedValue(0);
    mocks.issueUpdateMany.mockResolvedValue({ count: 0 });
    mocks.issueHelperDeleteMany.mockResolvedValue({ count: 0 });
    mocks.preventiveScheduleUpdateMany.mockResolvedValue({ count: 0 });
    mocks.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        user: { update: mocks.userUpdate, delete: mocks.userDelete },
        refreshToken: { updateMany: mocks.refreshTokenUpdateMany },
        issue: { updateMany: mocks.issueUpdateMany },
        issueHelper: { deleteMany: mocks.issueHelperDeleteMany },
        preventiveSchedule: { updateMany: mocks.preventiveScheduleUpdateMany },
      })
    );
  });

  it('onboards a new staff technician with hashed password and audit log', async () => {
    mocks.getAuthUser.mockResolvedValue(adminUser);
    mocks.userFindFirst.mockResolvedValue(null);
    mocks.deptFindFirst.mockResolvedValue({ id: '22222222-2222-4222-8222-222222222222' });
    mocks.userCreate.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Dawit T.',
      email: 'dawit@campus.edu',
      role: 'STAFF',
      departmentId: '22222222-2222-4222-8222-222222222222',
      isManager: false,
      isActive: true,
      specialty: 'High Voltage',
    });

    const req = new Request('http://localhost/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dawit T.',
        email: 'Dawit@Campus.EDU',
        password: 'TempPassword1!',
        role: 'STAFF',
        departmentId: '22222222-2222-4222-8222-222222222222',
        specialty: 'High Voltage',
      }),
    });

    const res = await onboardUser(req);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.email).toBe('dawit@campus.edu');
    expect(mocks.createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'admin.user.create' })
    );
  });

  it('prevents self-suspension and suspends target user while revoking sessions', async () => {
    mocks.getAuthUser.mockResolvedValue(adminUser);
    mocks.userFindUnique.mockResolvedValueOnce({
      id: adminUser.id,
      name: adminUser.name,
      email: adminUser.email,
      role: 'ADMIN',
      departmentId: null,
      isManager: false,
      isActive: true,
      specialty: null,
      tokenVersion: 1,
    });

    const selfRes = await updateUser(
      new Request(`http://localhost/api/users/${adminUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: false }),
      }),
      { params: Promise.resolve({ id: adminUser.id }) }
    );
    expect(selfRes.status).toBe(400);

    const targetId = '33333333-3333-4333-8333-333333333333';
    mocks.deptFindFirst.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Electrical',
    });
    mocks.userFindUnique.mockResolvedValueOnce({
      id: targetId,
      name: 'Dawit T.',
      email: 'dawit@campus.edu',
      role: 'STAFF',
      departmentId: '22222222-2222-4222-8222-222222222222',
      isManager: false,
      isActive: true,
      specialty: null,
      tokenVersion: 1,
    });
    mocks.userUpdate.mockResolvedValue({
      id: targetId,
      name: 'Dawit T.',
      email: 'dawit@campus.edu',
      role: 'STAFF',
      departmentId: '22222222-2222-4222-8222-222222222222',
      isManager: false,
      isActive: false,
      specialty: null,
    });
    mocks.refreshTokenUpdateMany.mockResolvedValue({ count: 2 });

    const suspendRes = await updateUser(
      new Request(`http://localhost/api/users/${targetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: false }),
      }),
      { params: Promise.resolve({ id: targetId }) }
    );

    expect(suspendRes.status).toBe(200);
    expect(mocks.refreshTokenUpdateMany).toHaveBeenCalled();
    expect(mocks.createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'admin.user.suspend', targetId })
    );
  });

  it('revokes all active sessions and increments tokenVersion on Force Logout', async () => {
    mocks.getAuthUser.mockResolvedValue(adminUser);
    const targetId = '33333333-3333-4333-8333-333333333333';
    mocks.userFindUnique.mockResolvedValue({
      id: targetId,
      name: 'Dawit T.',
      email: 'dawit@campus.edu',
      tokenVersion: 3,
    });
    mocks.refreshTokenUpdateMany.mockResolvedValue({ count: 3 });
    mocks.userUpdate.mockResolvedValue({ tokenVersion: 4 });

    const res = await revokeSessions(
      new Request(`http://localhost/api/users/${targetId}/revoke-sessions`, { method: 'POST' }),
      { params: Promise.resolve({ id: targetId }) }
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({ revokedSessions: 3, tokenVersion: 4 });
    expect(mocks.createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'admin.user.revoke_sessions', targetId })
    );
  });

  it('updates name/email/temporary password and cleans up active assignments on staff separation', async () => {
    mocks.getAuthUser.mockResolvedValue(adminUser);
    const targetId = '33333333-3333-4333-8333-333333333333';
    mocks.userFindUnique.mockResolvedValue({
      id: targetId,
      name: 'Dawit T.',
      email: 'dawit@campus.edu',
      role: 'STAFF',
      departmentId: '22222222-2222-4222-8222-222222222222',
      isManager: false,
      isActive: true,
      specialty: 'Electrical',
      tokenVersion: 1,
    });
    mocks.userFindFirst.mockResolvedValue(null);
    mocks.userUpdate.mockResolvedValue({
      id: targetId,
      name: 'Dawit Tesfaye',
      email: 'dawit.tesfaye@campus.edu',
      role: 'STUDENT',
      departmentId: null,
      isManager: false,
      isActive: true,
      specialty: null,
    });
    mocks.refreshTokenUpdateMany.mockResolvedValue({ count: 1 });
    mocks.issueUpdateMany.mockResolvedValue({ count: 2 });
    mocks.issueHelperDeleteMany.mockResolvedValue({ count: 1 });
    mocks.preventiveScheduleUpdateMany.mockResolvedValue({ count: 1 });

    const res = await updateUser(
      new Request(`http://localhost/api/users/${targetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Dawit Tesfaye',
          email: 'Dawit.Tesfaye@Campus.edu',
          newPassword: 'ResetTempPassword1!',
          role: 'STUDENT',
          departmentId: null,
        }),
      }),
      { params: Promise.resolve({ id: targetId }) }
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.cleanupSummary).toEqual({
      unassignedIssuesCount: 2,
      unassignedHelpersCount: 1,
      unassignedSchedulesCount: 1,
    });
    expect(mocks.notifyDepartmentManagers).toHaveBeenCalledWith(
      '22222222-2222-4222-8222-222222222222',
      expect.stringContaining('2 active ticket(s)')
    );
  });

  it('blocks deleting a user with reported issues (409) and deletes clean user accounts', async () => {
    mocks.getAuthUser.mockResolvedValue(adminUser);
    const targetId = '44444444-4444-4444-8444-444444444444';
    mocks.userFindUnique.mockResolvedValue({
      id: targetId,
      name: 'Clean User',
      email: 'clean@campus.edu',
      role: 'STUDENT',
      isActive: true,
    });

    mocks.issueCount.mockResolvedValueOnce(3);
    const conflictRes = await deleteUser(
      new Request(`http://localhost/api/users/${targetId}`, { method: 'DELETE' }),
      { params: Promise.resolve({ id: targetId }) }
    );
    expect(conflictRes.status).toBe(409);

    mocks.issueCount.mockResolvedValueOnce(0);
    mocks.userDelete.mockResolvedValueOnce({ id: targetId });
    const deleteRes = await deleteUser(
      new Request(`http://localhost/api/users/${targetId}`, { method: 'DELETE' }),
      { params: Promise.resolve({ id: targetId }) }
    );
    expect(deleteRes.status).toBe(200);
    expect(mocks.userDelete).toHaveBeenCalledWith({ where: { id: targetId } });
    expect(mocks.createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'admin.user.delete', targetId })
    );
  });
});
