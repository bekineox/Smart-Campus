import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindUnique: vi.fn(),
  issueUpdate: vi.fn(),
  auditCreate: vi.fn(),
  transaction: vi.fn(),
  createNotification: vi.fn(),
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
  createNotification: mocks.createNotification,
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
  notifyAdmins: mocks.notifyAdmins,
}));

import { POST } from '@/app/api/issues/[id]/escalate/route';

describe('POST /api/issues/[id]/escalate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
    mocks.notifyAdmins.mockResolvedValue(undefined);
    mocks.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        issue: { update: mocks.issueUpdate },
        auditLog: { create: mocks.auditCreate },
      })
    );
  });

  it('denies non-manager staff and cross-department managers with 403, and rejects resolved issues with 400', async () => {
    mocks.getAuthUser.mockResolvedValueOnce({
      id: 'tech-1',
      role: 'STAFF',
      isManager: false,
      departmentId: 'dept-elec',
    });
    const techForbidden = await POST(
      new Request('http://localhost/api/issues/iss-1/escalate', { method: 'POST' }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(techForbidden.status).toBe(403);

    mocks.getAuthUser.mockResolvedValueOnce({
      id: 'mgr-other',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-water',
    });
    mocks.issueFindUnique.mockResolvedValueOnce({
      id: 'iss-1',
      title: 'Dorm A blackout',
      status: 'ASSIGNED',
      priority: 'HIGH',
      assignedDepartmentId: 'dept-elec',
      assignedStaffId: null,
      escalationCount: 0,
    });
    const wrongDeptForbidden = await POST(
      new Request('http://localhost/api/issues/iss-1/escalate', { method: 'POST' }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(wrongDeptForbidden.status).toBe(403);

    mocks.getAuthUser.mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN' });
    mocks.issueFindUnique.mockResolvedValueOnce({
      id: 'iss-1',
      title: 'Resolved pipe',
      status: 'RESOLVED',
      priority: 'LOW',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: null,
      escalationCount: 0,
    });
    const closed = await POST(
      new Request('http://localhost/api/issues/iss-1/escalate', { method: 'POST' }),
      { params: Promise.resolve({ id: 'iss-1' }) }
    );
    expect(closed.status).toBe(400);
  });

  it('bumps priority, increments escalationCount, logs AuditLog, and notifies managers when triggered by Admin', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN', name: 'Admin' });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-1',
      title: 'Dorm A blackout',
      status: 'ASSIGNED',
      priority: 'HIGH',
      assignedDepartmentId: 'dept-elec',
      assignedStaffId: 'tech-1',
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
    expect(mocks.createNotification).toHaveBeenCalledWith(
      'tech-1',
      expect.stringContaining('SLA Escalation'),
      'iss-1'
    );
    expect(mocks.notifyDepartmentManagers).toHaveBeenCalledWith(
      'dept-elec',
      expect.stringContaining('SLA Escalation'),
      'iss-1'
    );
  });

  it('allows department managers to escalate issues in their own department and notifies technician + admins', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'mgr-1',
      role: 'STAFF',
      isManager: true,
      departmentId: 'dept-elec',
      name: 'Dept Manager',
    });
    mocks.issueFindUnique.mockResolvedValue({
      id: 'iss-2',
      title: 'Substation overheating',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      assignedDepartmentId: 'dept-elec',
      assignedStaffId: 'tech-2',
      assignedDepartment: { name: 'Electrical' },
      escalationCount: 0,
    });
    mocks.issueUpdate.mockResolvedValue({
      id: 'iss-2',
      title: 'Substation overheating',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      escalatedAt: new Date().toISOString(),
      escalationCount: 1,
      assignedDepartmentId: 'dept-elec',
    });
    mocks.auditCreate.mockResolvedValue({ id: 'audit-2' });

    const res = await POST(
      new Request('http://localhost/api/issues/iss-2/escalate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bumpPriority: true, note: 'Thermal reading rising' }),
      }),
      { params: Promise.resolve({ id: 'iss-2' }) }
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.priority).toBe('HIGH');
    expect(body.escalationCount).toBe(1);
    expect(mocks.auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'staff.manager.issue.escalate',
          targetId: 'iss-2',
        }),
      })
    );
    expect(mocks.createNotification).toHaveBeenCalledWith(
      'tech-2',
      expect.stringContaining('SLA Escalation'),
      'iss-2'
    );
    expect(mocks.notifyAdmins).toHaveBeenCalledWith(
      expect.stringContaining('SLA Escalation'),
      'iss-2'
    );
  });
});
