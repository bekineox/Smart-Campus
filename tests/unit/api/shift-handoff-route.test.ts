import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  getClientIp: vi.fn(() => '127.0.0.1'),
  issueFindMany: vi.fn(),
  issueUpdateMany: vi.fn(),
  issueHelperDeleteMany: vi.fn(),
  issueHelperCreateMany: vi.fn(),
  userFindMany: vi.fn(),
  userFindUnique: vi.fn(),
  userUpdate: vi.fn(),
  commentCreateMany: vi.fn(),
  auditLogCreate: vi.fn(),
  createNotification: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
  getClientIp: mocks.getClientIp,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    issue: {
      findMany: mocks.issueFindMany,
      updateMany: mocks.issueUpdateMany,
    },
    issueHelper: {
      deleteMany: mocks.issueHelperDeleteMany,
      createMany: mocks.issueHelperCreateMany,
    },
    user: {
      findMany: mocks.userFindMany,
      findUnique: mocks.userFindUnique,
      update: mocks.userUpdate,
    },
    comment: {
      createMany: mocks.commentCreateMany,
    },
    auditLog: {
      create: mocks.auditLogCreate,
    },
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        user: { update: mocks.userUpdate },
        issue: { updateMany: mocks.issueUpdateMany },
        issueHelper: {
          deleteMany: mocks.issueHelperDeleteMany,
          createMany: mocks.issueHelperCreateMany,
        },
        comment: { createMany: mocks.commentCreateMany },
        auditLog: { create: mocks.auditLogCreate },
      }),
  },
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  createNotification: mocks.createNotification,
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
}));

import { GET, POST } from '@/app/api/auth/shift-handoff/route';

const STAFF_ID = '11111111-1111-4111-8111-111111111111';
const TEAMMATE_ID = '22222222-2222-4222-8222-222222222222';
const MANAGER_ID = '44444444-4444-4444-8444-444444444444';
const TICKET_1 = '33333333-3333-4333-8333-333333333331';
const TICKET_2 = '33333333-3333-4333-8333-333333333332';

describe('GET & POST /api/auth/shift-handoff', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
    mocks.issueUpdateMany.mockResolvedValue({ count: 1 });
    mocks.issueHelperDeleteMany.mockResolvedValue({ count: 0 });
    mocks.issueHelperCreateMany.mockResolvedValue({ count: 1 });
    mocks.commentCreateMany.mockResolvedValue({ count: 1 });
    mocks.auditLogCreate.mockResolvedValue({});
  });

  it('GET returns LEAD and HELPER open tickets and includes department managers as teammates', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: STAFF_ID,
      name: 'Alex Tech',
      role: 'STAFF',
      departmentId: 'dept-1',
    });
    mocks.issueFindMany.mockResolvedValue([
      {
        id: TICKET_1,
        title: 'Lab 204 breaker',
        category: 'ELECTRICITY',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        location: 'Science Building, 2nd Floor',
        assignedStaffId: STAFF_ID,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: TICKET_2,
        title: 'Main conduit inspection',
        category: 'ELECTRICITY',
        status: 'ASSIGNED',
        priority: 'MEDIUM',
        location: 'Engineering Block',
        assignedStaffId: TEAMMATE_ID,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    mocks.userFindMany.mockResolvedValue([
      {
        id: MANAGER_ID,
        name: 'Manager',
        availability: 'AVAILABLE',
        specialty: null,
        isManager: true,
        assignedIssues: [],
        helpingIssues: [],
      },
      {
        id: TEAMMATE_ID,
        name: 'Sam Tech',
        availability: 'AVAILABLE',
        specialty: 'HVAC',
        isManager: false,
        assignedIssues: [{ id: 'x' }],
        helpingIssues: [{ id: 'h-1' }],
      },
    ]);

    const res = await GET(new Request('http://localhost:3000/api/auth/shift-handoff'));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.openTickets).toHaveLength(2);
    expect(json.openTickets.map((t: { assignmentRole: string }) => t.assignmentRole)).toEqual([
      'LEAD',
      'HELPER',
    ]);
    expect(json.teammates).toEqual([
      {
        id: TEAMMATE_ID,
        name: 'Sam Tech',
        availability: 'AVAILABLE',
        specialty: 'HVAC',
        isManager: false,
        activeCount: 2,
      },
      {
        id: MANAGER_ID,
        name: 'Manager',
        availability: 'AVAILABLE',
        specialty: null,
        isManager: true,
        activeCount: 0,
      },
    ]);
  });

  it('POST TRANSFER clocks OFF_DUTY, transfers lead tickets, writes handoff note, and notifies teammate', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: STAFF_ID,
      name: 'Alex Tech',
      role: 'STAFF',
      departmentId: 'dept-1',
    });
    mocks.issueFindMany.mockResolvedValue([
      {
        id: TICKET_1,
        title: 'Lab 204 breaker',
        status: 'IN_PROGRESS',
        assignedDepartmentId: 'dept-1',
        assignedStaffId: STAFF_ID,
        helpers: [],
      },
    ]);
    mocks.userFindUnique.mockResolvedValue({
      id: TEAMMATE_ID,
      name: 'Sam Tech',
      departmentId: 'dept-1',
      isActive: true,
      role: 'STAFF',
    });
    mocks.userUpdate.mockResolvedValue({
      id: STAFF_ID,
      availability: 'OFF_DUTY',
    });

    const req = new Request('http://localhost:3000/api/auth/shift-handoff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'TRANSFER',
        targetStaffId: TEAMMATE_ID,
        handoffNote: 'Breaker tested; waiting final check.',
        issueIds: [TICKET_1],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.handedOffCount).toBe(1);
    expect(json.targetStaffName).toBe('Sam Tech');

    expect(mocks.userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { availability: 'OFF_DUTY' },
      })
    );
    expect(mocks.issueUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: [TICKET_1] } },
      data: { assignedStaffId: TEAMMATE_ID, status: 'ASSIGNED' },
    });
    expect(mocks.commentCreateMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          issueId: TICKET_1,
          isInternal: true,
          content: expect.stringContaining('[Shift Handoff — Transferred to Sam Tech]'),
        }),
      ],
    });
    expect(mocks.createNotification).toHaveBeenCalledWith(
      TEAMMATE_ID,
      expect.stringContaining('Lab 204 breaker'),
      TICKET_1
    );
  });

  it('POST RELEASE unassigns tickets back to department queue and notifies managers', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: STAFF_ID,
      name: 'Alex Tech',
      role: 'STAFF',
      departmentId: 'dept-1',
    });
    mocks.issueFindMany.mockResolvedValue([
      {
        id: TICKET_1,
        title: 'Lab 204 breaker',
        status: 'IN_PROGRESS',
        assignedDepartmentId: 'dept-1',
        assignedStaffId: STAFF_ID,
        helpers: [],
      },
    ]);
    mocks.userUpdate.mockResolvedValue({
      id: STAFF_ID,
      availability: 'OFF_DUTY',
    });

    const req = new Request('http://localhost:3000/api/auth/shift-handoff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'RELEASE',
        handoffNote: 'Shift ended at 6 PM.',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mocks.issueUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: [TICKET_1] } },
      data: { assignedStaffId: null, status: 'ASSIGNED' },
    });
    expect(mocks.notifyDepartmentManagers).toHaveBeenCalledWith(
      'dept-1',
      expect.stringContaining('released 1 open ticket(s)'),
      TICKET_1
    );
  });

  it('POST TRANSFER & RELEASE handle helper assignments without unassigning the Lead Technician', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: STAFF_ID,
      name: 'Alex Tech',
      role: 'STAFF',
      departmentId: 'dept-1',
    });
    mocks.issueFindMany.mockResolvedValue([
      {
        id: TICKET_2,
        title: 'Main conduit inspection',
        status: 'IN_PROGRESS',
        assignedDepartmentId: 'dept-1',
        assignedStaffId: TEAMMATE_ID,
        helpers: [{ userId: STAFF_ID }],
      },
    ]);
    mocks.userFindUnique.mockResolvedValue({
      id: MANAGER_ID,
      name: 'Manager',
      departmentId: 'dept-1',
      isActive: true,
      role: 'STAFF',
    });
    mocks.userUpdate.mockResolvedValue({
      id: STAFF_ID,
      availability: 'OFF_DUTY',
    });

    const transferRes = await POST(
      new Request('http://localhost:3000/api/auth/shift-handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'TRANSFER',
          targetStaffId: MANAGER_ID,
          issueIds: [TICKET_2],
        }),
      })
    );
    expect(transferRes.status).toBe(200);
    expect(mocks.issueUpdateMany).not.toHaveBeenCalled();
    expect(mocks.issueHelperDeleteMany).toHaveBeenCalledWith({
      where: { issueId: { in: [TICKET_2] }, userId: STAFF_ID },
    });
    expect(mocks.issueHelperCreateMany).toHaveBeenCalledWith({
      data: [{ issueId: TICKET_2, userId: MANAGER_ID }],
      skipDuplicates: true,
    });

    vi.clearAllMocks();
    mocks.getAuthUser.mockResolvedValue({
      id: STAFF_ID,
      name: 'Alex Tech',
      role: 'STAFF',
      departmentId: 'dept-1',
    });
    mocks.issueFindMany.mockResolvedValue([
      {
        id: TICKET_2,
        title: 'Main conduit inspection',
        status: 'IN_PROGRESS',
        assignedDepartmentId: 'dept-1',
        assignedStaffId: TEAMMATE_ID,
        helpers: [{ userId: STAFF_ID }],
      },
    ]);
    mocks.userUpdate.mockResolvedValue({ id: STAFF_ID, availability: 'OFF_DUTY' });
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);

    const releaseRes = await POST(
      new Request('http://localhost:3000/api/auth/shift-handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'RELEASE',
          issueIds: [TICKET_2],
        }),
      })
    );
    expect(releaseRes.status).toBe(200);
    expect(mocks.issueUpdateMany).not.toHaveBeenCalled();
    expect(mocks.issueHelperDeleteMany).toHaveBeenCalledWith({
      where: { issueId: { in: [TICKET_2] }, userId: STAFF_ID },
    });
  });
});
