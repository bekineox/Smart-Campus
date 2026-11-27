import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindUnique: vi.fn(),
  issueUpdate: vi.fn(),
  auditCreate: vi.fn(),
  transaction: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
  notifyAdmins: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
  getClientIp: () => '127.0.0.1',
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findUnique: mocks.issueFindUnique,
      update: mocks.issueUpdate,
    },
    auditLog: {
      create: mocks.auditCreate,
    },
    $transaction: mocks.transaction,
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
  notifyAdmins: mocks.notifyAdmins,
}));

import { POST } from '@/app/api/issues/[id]/escalate/route';

describe('POST /api/issues/[id]/escalate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
    mocks.notifyAdmins.mockResolvedValue(undefined);
    mocks.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        issue: { update: mocks.issueUpdate },
        auditLog: { create: mocks.auditCreate },
      })
    );
  });

  it('denies non-admin callers with 403 and rejects resolved issues with 400', async () => {
    mocks.getAuthUser.mockResolvedValueOnce({ id: 'mgr-1', role: 'STAFF', isManager: true });
    const forbidden = await POST(
      new Request('http://localhost/api/issues/iss-1/escalate', { method: 'POST' }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(forbidden.status).toBe(403);

    mocks.getAuthUser.mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN' });
    mocks.issueFindUnique.mockResolvedValueOnce({
      id: 'iss-1',
      title: 'Resolved pipe',
      status: 'RESOLVED',
      priority: 'LOW',
      assignedDepartmentId: 'dept-1',
      escalationCount: 0,
    });
    const closed = await POST(
      new Request('http://localhost/api/issues/iss-1/escalate', { method: 'POST' }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(closed.status).toBe(400);
  });

  it('bumps priority, increments escalationCount, logs AuditLog, and notifies managers', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN', name: 'Admin' });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      title: 'Dorm A blackout',
      status: 'ASSIGNED',
      priority: 'HIGH',
      assignedDepartmentId: 'dept-elec',
      assignedDepartment: { name: 'Electrical' },
      escalationCount: 0,
    });
    mocks.issueUpdate.mockResolvedValue({
      id: 'iss-1',
      title: 'Dorm A blackout',
      status: 'ASSIGNED',
      priority: 'CRITICAL',
      escalatedAt: new Date().toISOString(),
      escalationCount: 1,
      assignedDepartmentId: 'dept-elec',
    });
    mocks.auditCreate.mockResolvedValue({ id: 'audit-1' });

    const res = await POST(
      new Request('http://localhost/api/issues/iss-1/escalate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bumpPriority: true }),
      }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.priority).toBe('CRITICAL');
    expect(body.escalationCount).toBe(1);
    expect(mocks.auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'admin.issue.escalate',
          targetId: 'iss-1',
        }),
      })
    );
    expect(mocks.notifyDepartmentManagers).toHaveBeenCalledWith(
      'dept-elec',
      expect.stringContaining('SLA Escalation'),
      'iss-1'
    );
  });
});
