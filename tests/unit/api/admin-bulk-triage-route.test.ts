import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  departmentFindFirst: vi.fn(),
  issueFindMany: vi.fn(),
  issueUpdateMany: vi.fn(),
  auditCreate: vi.fn(),
  transaction: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
  getClientIp: () => '127.0.0.1',
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    department: {
      findFirst: mocks.departmentFindFirst,
    },
    issue: {
      findMany: mocks.issueFindMany,
      updateMany: mocks.issueUpdateMany,
    },
    auditLog: {
      create: mocks.auditCreate,
    },
    $transaction: mocks.transaction,
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
}));

import { POST } from '@/app/api/admin/issues/bulk/route';

const UUID_1 = '11111111-1111-4111-8111-111111111111';
const UUID_2 = '22222222-2222-4222-8222-222222222222';
const DEPT_UUID = '33333333-3333-4333-8333-333333333333';

describe('POST /api/admin/issues/bulk', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
    mocks.issueUpdateMany.mockResolvedValue({ count: 1 });
    mocks.auditCreate.mockResolvedValue({ id: 'audit-1' });
    mocks.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        issue: { updateMany: mocks.issueUpdateMany },
        auditLog: { create: mocks.auditCreate },
      })
    );
  });

  it('denies non-admin callers with 403', async () => {
    mocks.getAuthUser.mockResolvedValueOnce({ id: 'staff-1', role: 'STAFF', isManager: true });

    const res = await POST(
      new Request('http://localhost/api/admin/issues/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issueIds: [UUID_1], priority: 'HIGH' }),
      })
    );

    expect(res.status).toBe(403);
  });

  it('returns 400 on invalid payload or non-operational target department', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });

    const emptyRes = await POST(
      new Request('http://localhost/api/admin/issues/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issueIds: [], priority: 'HIGH' }),
      })
    );
    expect(emptyRes.status).toBe(400);

    mocks.departmentFindFirst.mockResolvedValueOnce(null);
    const inactiveDeptRes = await POST(
      new Request('http://localhost/api/admin/issues/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issueIds: [UUID_1], assignedDepartmentId: DEPT_UUID }),
      })
    );
    expect(inactiveDeptRes.status).toBe(400);
  });

  it('bulk routes issues, promotes REPORTED -> ASSIGNED, logs AuditLog, and notifies managers', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN', name: 'Admin' });
    mocks.departmentFindFirst.mockResolvedValue({ id: DEPT_UUID, name: 'Electrical' });
    mocks.issueFindMany.mockResolvedValue([
      { id: UUID_1, status: 'REPORTED', priority: 'MEDIUM', assignedDepartmentId: null },
      { id: UUID_2, status: 'IN_PROGRESS', priority: 'HIGH', assignedDepartmentId: 'other-dept' },
    ]);

    const res = await POST(
      new Request('http://localhost/api/admin/issues/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issueIds: [UUID_1, UUID_2],
          assignedDepartmentId: DEPT_UUID,
          priority: 'CRITICAL',
        }),
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toEqual({
      updatedCount: 2,
      updatedIds: [UUID_1, UUID_2],
      departmentName: 'Electrical',
    });

    expect(mocks.issueUpdateMany).toHaveBeenNthCalledWith(1, {
      where: { id: { in: [UUID_1] } },
      data: {
        assignedDepartmentId: DEPT_UUID,
        status: 'ASSIGNED',
        priority: 'CRITICAL',
      },
    });
    expect(mocks.issueUpdateMany).toHaveBeenNthCalledWith(2, {
      where: { id: { in: [UUID_2] } },
      data: {
        assignedDepartmentId: DEPT_UUID,
        priority: 'CRITICAL',
      },
    });
    expect(mocks.auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'admin-1',
          action: 'admin.issues.bulk_triage',
          targetType: 'Issue',
          targetId: null,
        }),
      })
    );
    expect(mocks.notifyDepartmentManagers).toHaveBeenCalledWith(
      DEPT_UUID,
      'Admin bulk-routed 2 issue(s) to Electrical.',
      undefined
    );
  });

  it('updates priority without notifying managers when department is unchanged', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    mocks.issueFindMany.mockResolvedValue([
      { id: UUID_1, status: 'ASSIGNED', priority: 'LOW', assignedDepartmentId: DEPT_UUID },
    ]);

    const res = await POST(
      new Request('http://localhost/api/admin/issues/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issueIds: [UUID_1], priority: 'HIGH' }),
      })
    );

    expect(res.status).toBe(200);
    expect(mocks.issueUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: [UUID_1] } },
      data: { priority: 'HIGH' },
    });
    expect(mocks.notifyDepartmentManagers).not.toHaveBeenCalled();
  });
});
