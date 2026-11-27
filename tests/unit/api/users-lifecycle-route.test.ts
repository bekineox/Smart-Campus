import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  userFindFirst: vi.fn(),
  userFindUnique: vi.fn(),
  userCreate: vi.fn(),
  userUpdate: vi.fn(),
  userCount: vi.fn(),
  deptFindFirst: vi.fn(),
  refreshTokenUpdateMany: vi.fn(),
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

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findFirst: mocks.userFindFirst,
      findUnique: mocks.userFindUnique,
      create: mocks.userCreate,
      update: mocks.userUpdate,
      count: mocks.userCount,
    },
    department: {
      findFirst: mocks.deptFindFirst,
    },
    refreshToken: {
      updateMany: mocks.refreshTokenUpdateMany,
    },
    $transaction: mocks.transaction,
  },
}));

import { POST as onboardUser } from '@/app/api/users/route';
import { PATCH as updateUser } from '@/app/api/users/[id]/route';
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
    mocks.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        user: { update: mocks.userUpdate },
        refreshToken: { updateMany: mocks.refreshTokenUpdateMany },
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
});
