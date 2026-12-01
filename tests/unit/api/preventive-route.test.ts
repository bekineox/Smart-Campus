import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  issueFindMany: vi.fn(),
  scheduleFindMany: vi.fn(),
  scheduleFindUnique: vi.fn(),
  scheduleUpsert: vi.fn(),
  scheduleUpdate: vi.fn(),
  scheduleDelete: vi.fn(),
  departmentFindFirst: vi.fn(),
  userFindFirst: vi.fn(),
  issueCreate: vi.fn(),
  transaction: vi.fn(),
  createNotification: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
  createAuditLog: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog: mocks.createAuditLog,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findMany: mocks.issueFindMany,
      create: mocks.issueCreate,
    },
    preventiveSchedule: {
      findMany: mocks.scheduleFindMany,
      findUnique: mocks.scheduleFindUnique,
      upsert: mocks.scheduleUpsert,
      update: mocks.scheduleUpdate,
      delete: mocks.scheduleDelete,
    },
    department: {
      findFirst: mocks.departmentFindFirst,
    },
    user: {
      findFirst: mocks.userFindFirst,
    },
    $transaction: mocks.transaction,
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  createNotification: mocks.createNotification,
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
}));

import { GET, POST } from '@/app/api/preventive/route';
import { PATCH as patchSchedule } from '@/app/api/preventive/[id]/route';
import { POST as triggerRun } from '@/app/api/preventive/[id]/run/route';

const managerUser = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Elena M.',
  email: 'elena@campus.edu',
  role: 'STAFF' as const,
  isManager: true,
  departmentId: '22222222-2222-4222-8222-222222222222',
};

describe('Preventive Maintenance API routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
    mocks.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        preventiveSchedule: {
          upsert: mocks.scheduleUpsert,
          update: mocks.scheduleUpdate,
        },
        issue: {
          create: mocks.issueCreate,
        },
      })
    );
  });

  it('rejects unauthenticated requests with 401 and non-manager technicians with 403', async () => {
    mocks.getAuthUser.mockResolvedValueOnce(null);
    const unauth = await GET(new Request('http://localhost/api/preventive'));
    expect(unauth.status).toBe(401);

    mocks.getAuthUser.mockResolvedValueOnce({
      ...managerUser,
      isManager: false,
    });
    const forbidden = await GET(new Request('http://localhost/api/preventive'));
    expect(forbidden.status).toBe(403);
  });

  it('returns filtered chronic alerts excluding patterns already scheduled', async () => {
    mocks.getAuthUser.mockResolvedValue(managerUser);
    const recentDate = new Date().toISOString();

    mocks.issueFindMany.mockResolvedValue([
      {
        id: 'i1',
        title: 'Gate 3 streetlight tripped',
        description: 'Lamp dark',
        category: 'ELECTRICITY',
        status: 'RESOLVED',
        priority: 'MEDIUM',
        location: 'Gate 3 Entrance',
        latitude: null,
        longitude: null,
        assignedDepartmentId: managerUser.departmentId,
        assignedDepartment: { id: managerUser.departmentId, name: 'Electrical' },
        createdAt: recentDate,
      },
      {
        id: 'i2',
        title: 'Streetlight out again at Gate 3',
        description: 'Breaker tripped',
        category: 'ELECTRICITY',
        status: 'REPORTED',
        priority: 'HIGH',
        location: 'Gate 3 Entrance',
        latitude: null,
        longitude: null,
        assignedDepartmentId: managerUser.departmentId,
        assignedDepartment: { id: managerUser.departmentId, name: 'Electrical' },
        createdAt: recentDate,
      },
    ]);
    mocks.scheduleFindMany.mockResolvedValue([]);

    const res = await GET(new Request('http://localhost/api/preventive?windowDays=30'));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.alerts).toHaveLength(1);
    expect(body.summary.alertCount).toBe(1);
  });

  it('creates schedule and immediately creates [PM] work order when createWorkOrderNow=true', async () => {
    mocks.getAuthUser.mockResolvedValue(managerUser);
    mocks.departmentFindFirst.mockResolvedValue({ id: managerUser.departmentId });
    mocks.userFindFirst.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      departmentId: managerUser.departmentId,
    });
    mocks.scheduleUpsert.mockResolvedValue({
      id: 'sched-1',
      title: 'Gate 3 Streetlight Inspection',
      description: 'Inspect breaker panel and surge arrestor.',
      category: 'ELECTRICITY',
      priority: 'HIGH',
      location: 'Gate 3',
      latitude: null,
      longitude: null,
    });
    mocks.issueCreate.mockResolvedValue({
      id: 'pm-issue-1',
      title: '[PM] Gate 3 Streetlight Inspection',
      status: 'ASSIGNED',
    });

    const req = new Request('http://localhost/api/preventive', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fingerprintKey: 'ELECTRICITY::gate-3::streetlight',
        title: 'Gate 3 Streetlight Inspection',
        description: 'Inspect breaker panel and surge arrestor.',
        category: 'ELECTRICITY',
        priority: 'HIGH',
        location: 'Gate 3',
        assignedStaffId: '33333333-3333-4333-8333-333333333333',
        intervalDays: 14,
        sourceIssueCount: 2,
        createWorkOrderNow: true,
      }),
    });

    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.createdIssue.id).toBe('pm-issue-1');
    expect(mocks.createNotification).toHaveBeenCalledWith(
      '33333333-3333-4333-8333-333333333333',
      expect.stringContaining('[PM] Gate 3 Streetlight Inspection'),
      'pm-issue-1'
    );
  });

  it('runs an existing preventive schedule and generates a new inspection ticket', async () => {
    mocks.getAuthUser.mockResolvedValue(managerUser);
    mocks.scheduleFindUnique.mockResolvedValue({
      id: 'sched-1',
      title: 'Library 3rd Floor AC checkup',
      description: 'Clean coils and flush drain pan.',
      category: 'ELECTRICITY',
      priority: 'MEDIUM',
      location: 'Main Library 3rd Floor',
      latitude: null,
      longitude: null,
      departmentId: managerUser.departmentId,
      assignedStaffId: null,
      intervalDays: 30,
      status: 'ACTIVE',
    });
    mocks.issueCreate.mockResolvedValue({
      id: 'pm-issue-2',
      title: '[PM] Library 3rd Floor AC checkup',
      status: 'REPORTED',
      assignedStaffId: null,
    });
    mocks.scheduleUpdate.mockResolvedValue({
      id: 'sched-1',
      status: 'ACTIVE',
    });

    const res = await triggerRun(new Request('http://localhost/api/preventive/sched-1/run', { method: 'POST' }), {
      params: Promise.resolve({ id: 'sched-1' }),
    });
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.issue.id).toBe('pm-issue-2');
    expect(mocks.notifyDepartmentManagers).toHaveBeenCalled();
  });

  it('updates schedule departmentId, location, category, and clears stale technician when ADMIN transfers departments', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'admin-1',
      name: 'Root Admin',
      email: 'admin@campus.edu',
      role: 'ADMIN',
    });
    const newDeptId = '55555555-5555-4555-8555-555555555555';
    mocks.scheduleFindUnique.mockResolvedValue({
      id: 'sched-1',
      title: 'Old Checkup',
      description: 'Old detailed checklist here.',
      category: 'ELECTRICITY',
      priority: 'MEDIUM',
      location: 'Building A',
      departmentId: '22222222-2222-4222-8222-222222222222',
      assignedStaffId: 'staff-old',
      intervalDays: 30,
      status: 'ACTIVE',
    });
    mocks.departmentFindFirst.mockResolvedValue({ id: newDeptId });
    mocks.scheduleUpdate.mockResolvedValue({
      id: 'sched-1',
      title: 'Updated Checkup',
      category: 'WATER',
      location: 'Building B Pump Room',
      departmentId: newDeptId,
      assignedStaffId: null,
      status: 'ACTIVE',
    });

    const res = await patchSchedule(
      new Request('http://localhost/api/preventive/sched-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Updated Checkup',
          category: 'WATER',
          location: 'Building B Pump Room',
          departmentId: newDeptId,
        }),
      }),
      { params: Promise.resolve({ id: 'sched-1' }) }
    );

    expect(res.status).toBe(200);
    expect(mocks.scheduleUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'sched-1' },
        data: expect.objectContaining({
          title: 'Updated Checkup',
          category: 'WATER',
          location: 'Building B Pump Room',
          departmentId: newDeptId,
          assignedStaffId: null,
        }),
      })
    );
  });
});
