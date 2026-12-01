import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  slaPolicyFindUnique: vi.fn(),
  slaPolicyUpsert: vi.fn(),
  issueFindMany: vi.fn(),
  issueUpdate: vi.fn(),
  transaction: vi.fn(),
  createAuditLog: vi.fn(),
  createNotification: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
  notifyAdmins: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    slaPolicy: {
      findUnique: mocks.slaPolicyFindUnique,
      upsert: mocks.slaPolicyUpsert,
    },
    issue: {
      findMany: mocks.issueFindMany,
      update: mocks.issueUpdate,
    },
    $transaction: mocks.transaction,
  },
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog: mocks.createAuditLog,
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  createNotification: mocks.createNotification,
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
  notifyAdmins: mocks.notifyAdmins,
}));

import { GET, PUT } from '@/app/api/admin/sla-policy/route';
import { POST as SWEEP } from '@/app/api/admin/sla-policy/sweep/route';

describe('/api/admin/sla-policy & /sweep', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createAuditLog.mockResolvedValue({ id: 'audit-1' });
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
    mocks.notifyAdmins.mockResolvedValue(undefined);
    mocks.issueUpdate.mockResolvedValue({});
    mocks.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({ issue: { update: mocks.issueUpdate } })
    );
  });

  it('forbids non-admin access with 403', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'staff-1', role: 'STAFF', isManager: true });

    expect((await GET(new Request('http://localhost/api/admin/sla-policy'))).status).toBe(403);
    expect(
      (
        await PUT(
          new Request('http://localhost/api/admin/sla-policy', {
            method: 'PUT',
            body: JSON.stringify({ criticalHours: 2 }),
          })
        )
      ).status
    ).toBe(403);
    expect(
      (await SWEEP(new Request('http://localhost/api/admin/sla-policy/sweep', { method: 'POST' })))
        .status
    ).toBe(403);
  });

  it('saves custom SLA targets and logs AuditLog on PUT', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    mocks.slaPolicyFindUnique.mockResolvedValueOnce(null);
    const now = new Date('2026-11-27T12:00:00.000Z');
    mocks.slaPolicyUpsert.mockResolvedValueOnce({
      id: 'default',
      criticalHours: 2,
      highHours: 12,
      mediumHours: 48,
      lowHours: 120,
      verificationReminderHours: 24,
      autoCloseVerificationHours: 96,
      autoBumpPriorityOnSweep: true,
      lastSweepAt: null,
      lastSweepSummary: null,
      updatedAt: now,
      updatedBy: { name: 'Admin', email: 'admin@campus.edu' },
    });

    const res = await PUT(
      new Request('http://localhost/api/admin/sla-policy', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          criticalHours: 2,
          highHours: 12,
          mediumHours: 48,
          lowHours: 120,
          verificationReminderHours: 24,
          autoCloseVerificationHours: 96,
          autoBumpPriorityOnSweep: true,
        }),
      })
    );

    expect(res.status).toBe(200);
    const saved = await res.json();
    expect(saved.criticalHours).toBe(2);
    expect(saved.autoCloseVerificationHours).toBe(96);
    expect(mocks.createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'admin.sla_policy.update',
        targetType: 'SlaPolicy',
      })
    );
  });

  it('sweeps breached SLA tickets, reminds/auto-closes stale verifications, and logs AuditLog', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    const now = Date.now();
    mocks.slaPolicyFindUnique.mockResolvedValueOnce({
      id: 'default',
      criticalHours: 2,
      highHours: 24,
      mediumHours: 72,
      lowHours: 168,
      verificationReminderHours: 24,
      autoCloseVerificationHours: 72,
      autoBumpPriorityOnSweep: true,
      lastSweepAt: null,
      lastSweepSummary: null,
      updatedAt: new Date(now),
      updatedBy: null,
    });
    mocks.slaPolicyUpsert.mockResolvedValueOnce({});

    mocks.issueFindMany.mockResolvedValueOnce([
      // Breached HIGH ticket (> 24h) -> bump to CRITICAL and notify dept managers
      {
        id: 'iss-breached',
        title: 'Dorm Generator Fault',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        createdAt: new Date(now - 30 * 3600_000),
        updatedAt: new Date(now - 20 * 3600_000),
        escalatedAt: null,
        escalationCount: 0,
        assignedDepartmentId: 'dept-elec',
        authorId: 'stu-1',
      },
      // Recently escalated breached ticket within 12h cooldown -> skipped
      {
        id: 'iss-cooldown',
        title: 'Gate Light Out',
        status: 'ASSIGNED',
        priority: 'CRITICAL',
        createdAt: new Date(now - 10 * 3600_000),
        updatedAt: new Date(now - 2 * 3600_000),
        escalatedAt: new Date(now - 2 * 3600_000),
        escalationCount: 1,
        assignedDepartmentId: 'dept-elec',
        authorId: 'stu-2',
      },
      // Stale VERIFICATION > 72h -> auto-closed to RESOLVED
      {
        id: 'iss-autoclose',
        title: 'Leaking Sink Fixed',
        status: 'VERIFICATION',
        priority: 'MEDIUM',
        createdAt: new Date(now - 120 * 3600_000),
        updatedAt: new Date(now - 80 * 3600_000),
        escalatedAt: null,
        escalationCount: 0,
        assignedDepartmentId: 'dept-plumb',
        authorId: 'stu-3',
      },
      // Stale VERIFICATION > 24h and < 72h -> reminder notification
      {
        id: 'iss-remind',
        title: 'Projector Bulb Replaced',
        status: 'VERIFICATION',
        priority: 'LOW',
        createdAt: new Date(now - 60 * 3600_000),
        updatedAt: new Date(now - 30 * 3600_000),
        escalatedAt: null,
        escalationCount: 0,
        assignedDepartmentId: 'dept-av',
        authorId: 'stu-4',
      },
    ]);

    const res = await SWEEP(
      new Request('http://localhost/api/admin/sla-policy/sweep', { method: 'POST' })
    );

    expect(res.status).toBe(200);
    const summary = await res.json();
    expect(summary.escalatedCount).toBe(1);
    expect(summary.escalatedIssueIds).toEqual(['iss-breached']);
    expect(summary.verificationAutoClosedCount).toBe(1);
    expect(summary.verificationRemindedCount).toBe(1);

    expect(mocks.issueUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'iss-breached' },
        data: expect.objectContaining({ priority: 'CRITICAL' }),
      })
    );
    expect(mocks.issueUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'iss-autoclose' },
        data: expect.objectContaining({ status: 'RESOLVED' }),
      })
    );
    expect(mocks.notifyDepartmentManagers).toHaveBeenCalledWith(
      'dept-elec',
      expect.stringContaining('Dorm Generator Fault'),
      'iss-breached'
    );
    expect(mocks.createNotification).toHaveBeenCalledTimes(2);
    expect(mocks.createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'admin.sla_policy.sweep',
        targetType: 'SlaPolicy',
      })
    );
  });

  it('rejects non-monotonic SLA hour targets and invalid verification windows with 400', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });

    const badOrder = await PUT(
      new Request('http://localhost/api/admin/sla-policy', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          criticalHours: 30,
          highHours: 24,
          mediumHours: 72,
          lowHours: 168,
          verificationReminderHours: 48,
          autoCloseVerificationHours: 120,
          autoBumpPriorityOnSweep: true,
        }),
      })
    );
    expect(badOrder.status).toBe(400);

    const badVerifyWindow = await PUT(
      new Request('http://localhost/api/admin/sla-policy', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          criticalHours: 4,
          highHours: 24,
          mediumHours: 72,
          lowHours: 168,
          verificationReminderHours: 120,
          autoCloseVerificationHours: 96,
          autoBumpPriorityOnSweep: true,
        }),
      })
    );
    expect(badVerifyWindow.status).toBe(400);
  });
});
