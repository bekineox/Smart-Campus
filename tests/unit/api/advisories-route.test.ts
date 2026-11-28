import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  departmentFindUnique: vi.fn(),
  userFindMany: vi.fn(),
  advisoryFindMany: vi.fn(),
  advisoryCreate: vi.fn(),
  notificationCreateManyAndReturn: vi.fn(),
  transaction: vi.fn(),
  createAuditLog: vi.fn(),
  emit: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    department: { findUnique: mocks.departmentFindUnique },
    user: { findMany: mocks.userFindMany },
    campusAdvisory: {
      findMany: mocks.advisoryFindMany,
      create: mocks.advisoryCreate,
    },
    notification: { createManyAndReturn: mocks.notificationCreateManyAndReturn },
    $transaction: mocks.transaction,
  },
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog: mocks.createAuditLog,
}));

vi.mock('@/lib/events', () => ({
  notificationEmitter: { emit: mocks.emit },
}));

import { GET, POST } from '@/app/api/advisories/route';

const DEPT_UUID = '33333333-3333-4333-8333-333333333333';

describe('/api/advisories', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createAuditLog.mockResolvedValue({ id: 'audit-1' });
    mocks.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        campusAdvisory: { create: mocks.advisoryCreate },
        notification: { createManyAndReturn: mocks.notificationCreateManyAndReturn },
      })
    );
  });

  it('denies scope=all and POST for non-admin users with 403', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });

    const getRes = await GET(new Request('http://localhost/api/advisories?scope=all'));
    expect(getRes.status).toBe(403);

    const postRes = await POST(
      new Request('http://localhost/api/advisories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Campus shutdown notice' }),
      })
    );
    expect(postRes.status).toBe(403);
  });

  it('filters active pinned banners by viewer role/department on GET scope=active', async () => {
    mocks.getAuthUser.mockResolvedValueOnce({
      id: 'stu-1',
      role: 'STUDENT',
      isManager: false,
      departmentId: null,
    });
    mocks.advisoryFindMany.mockResolvedValueOnce([
      {
        id: 'adv-all',
        title: 'Library AC Shutdown',
        message: 'Out until 17:00',
        audience: 'ALL',
        severity: 'MAINTENANCE',
        pinBanner: true,
        isActive: true,
        expiresAt: null,
      },
      {
        id: 'adv-managers',
        title: 'Managers Sync',
        message: 'SLA review at 15:00',
        audience: 'MANAGERS',
        severity: 'INFO',
        pinBanner: true,
        isActive: true,
        expiresAt: null,
      },
    ]);

    const res = await GET(new Request('http://localhost/api/advisories?scope=active'));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.advisories).toHaveLength(1);
    expect(data.advisories[0].id).toBe('adv-all');
  });

  it('requires departmentId when audience=DEPARTMENT and creates targeted advisory + notifications', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN', name: 'Admin' });

    const badRes = await POST(
      new Request('http://localhost/api/advisories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Switchboard maintenance in Building B',
          audience: 'DEPARTMENT',
        }),
      })
    );
    expect(badRes.status).toBe(400);

    mocks.departmentFindUnique.mockResolvedValueOnce({ id: DEPT_UUID, name: 'Electrical' });
    mocks.userFindMany.mockResolvedValueOnce([{ id: 'tech-1' }, { id: 'tech-2' }]);
    mocks.advisoryCreate.mockResolvedValueOnce({
      id: 'adv-1',
      title: 'Substation Outage',
      message: 'Power isolated until 17:00',
      audience: 'DEPARTMENT',
      severity: 'EMERGENCY',
      departmentId: DEPT_UUID,
      pinBanner: true,
    });
    mocks.notificationCreateManyAndReturn.mockResolvedValueOnce([
      { id: 'n1', userId: 'tech-1', message: '[OUTAGE] Substation Outage: Power isolated until 17:00' },
      { id: 'n2', userId: 'tech-2', message: '[OUTAGE] Substation Outage: Power isolated until 17:00' },
    ]);

    const res = await POST(
      new Request('http://localhost/api/advisories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Substation Outage',
          message: 'Power isolated until 17:00',
          audience: 'DEPARTMENT',
          departmentId: DEPT_UUID,
          severity: 'EMERGENCY',
          pinBanner: true,
        }),
      })
    );

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.count).toBe(2);
    expect(mocks.userFindMany).toHaveBeenCalledWith({
      where: { isActive: true, role: 'STAFF', departmentId: DEPT_UUID },
      select: { id: true },
    });
    expect(mocks.emit).toHaveBeenCalledTimes(2);
    expect(mocks.createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'admin.advisory.create',
        targetType: 'CampusAdvisory',
        targetId: 'adv-1',
      })
    );
  });

  it('returns specific validation detail message when banner expiry is in the past', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'adm-1',
      role: 'ADMIN',
      isManager: false,
      departmentId: null,
    });

    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const res = await POST(
      new Request('http://localhost/api/advisories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Campus Wi-Fi Outage',
          message: 'Please hold off on duplicate tickets.',
          audience: 'ALL',
          severity: 'MAINTENANCE',
          pinBanner: true,
          expiresAt: pastIso,
        }),
      })
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.message).toBe('Banner expiry time must be in the future.');
  });
});
