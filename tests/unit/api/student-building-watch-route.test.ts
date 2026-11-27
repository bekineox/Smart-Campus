import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  getClientIp: vi.fn(() => '127.0.0.1'),
  auditLogFindFirst: vi.fn(),
  auditLogFindMany: vi.fn(),
  auditLogCreate: vi.fn(),
  issueFindMany: vi.fn(),
  preventiveFindMany: vi.fn(),
  advisoryFindMany: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
  getClientIp: mocks.getClientIp,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    auditLog: {
      findFirst: mocks.auditLogFindFirst,
      findMany: mocks.auditLogFindMany,
      create: mocks.auditLogCreate,
    },
    issue: {
      findMany: mocks.issueFindMany,
    },
    preventiveSchedule: {
      findMany: mocks.preventiveFindMany,
    },
    campusAdvisory: {
      findMany: mocks.advisoryFindMany,
    },
  },
}));

import { GET, PUT } from '@/app/api/student/building-watch/route';

describe('GET & PUT /api/student/building-watch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auditLogFindMany.mockResolvedValue([]);
    mocks.preventiveFindMany.mockResolvedValue([]);
    mocks.advisoryFindMany.mockResolvedValue([]);
  });

  it('returns 401 unauthenticated and 403 for non-student users', async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    expect(
      (await GET(new Request('http://localhost/api/student/building-watch'))).status
    ).toBe(401);

    mocks.getAuthUser.mockResolvedValue({ id: 'staff-1', role: 'STAFF' });
    expect(
      (await GET(new Request('http://localhost/api/student/building-watch'))).status
    ).toBe(403);
  });

  it('aggregates open faults, blockers, advisories, preventive checkups, and verified fixes per saved zone', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    mocks.auditLogFindFirst.mockResolvedValue({
      metadata: { savedZones: ['Dormitory Block A'] },
    });

    // First call: open issues; Second call: recent resolved fixes
    mocks.issueFindMany
      .mockResolvedValueOnce([
        {
          id: 'open-1',
          title: 'Low water pressure on 2nd floor',
          category: 'WATER',
          status: 'IN_PROGRESS',
          priority: 'HIGH',
          location: 'Dormitory Block A, 2nd Floor West Restrooms',
          affectedStudentsCount: 12,
          supportVotesCount: 5,
          createdAt: new Date('2026-11-27T08:00:00.000Z'),
          updatedAt: new Date('2026-11-27T10:00:00.000Z'),
          impacts: [{ id: 'imp-1' }],
          upvotes: [],
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 'fix-1',
          title: 'Hallway light repaired',
          category: 'DORMITORY',
          location: 'Dormitory Block A, 1st Floor',
          updatedAt: new Date('2026-11-26T16:00:00.000Z'),
          rating: 5,
          afterImageUrl: null,
        },
      ]);

    mocks.auditLogFindMany.mockResolvedValue([
      {
        action: 'issue.blocker.set',
        targetId: 'open-1',
        createdAt: new Date('2026-11-27T10:00:00.000Z'),
        actorId: 'tech-1',
        actor: { id: 'tech-1', name: 'Alex Tech' },
        metadata: {
          reason: 'WAITING_PARTS',
          etaNote: 'Pressure valve arriving tomorrow',
        },
      },
    ]);

    mocks.preventiveFindMany.mockResolvedValue([
      {
        id: 'pm-1',
        title: '[PM] Water line check — Dormitory Block A',
        category: 'WATER',
        location: 'Dormitory Block A, 2nd Floor',
        nextDueAt: new Date('2026-12-01T08:00:00.000Z'),
        intervalDays: 30,
      },
    ]);

    mocks.advisoryFindMany.mockResolvedValue([
      {
        id: 'adv-1',
        title: 'Dormitory Block A Water Maintenance',
        message: 'Main riser shutoff from 2 PM to 4 PM.',
        audience: 'STUDENTS',
        severity: 'MAINTENANCE',
        departmentId: null,
        isActive: true,
        pinBanner: true,
        expiresAt: null,
        createdAt: new Date('2026-11-27T07:00:00.000Z'),
      },
    ]);

    const res = await GET(new Request('http://localhost/api/student/building-watch'));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.savedZones).toEqual(['Dormitory Block A']);
    expect(json.highlightedAdvisories).toHaveLength(1);
    expect(json.buildings).toHaveLength(1);
    expect(json.buildings[0].summary).toMatchObject({
      openCount: 1,
      blockedCount: 1,
      preventiveCount: 1,
      advisoryCount: 1,
      verifiedCount: 1,
    });
    expect(json.buildings[0].openFaults[0]).toMatchObject({
      id: 'open-1',
      isAffected: true,
      blocker: expect.objectContaining({
        reason: 'WAITING_PARTS',
        etaNote: 'Pressure valve arriving tomorrow',
      }),
    });
  });

  it('PUT saves pinned campus zones and validates max 3 zones', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });
    mocks.auditLogCreate.mockResolvedValue({});
    mocks.issueFindMany.mockResolvedValue([]);

    const badRes = await PUT(
      new Request('http://localhost/api/student/building-watch', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ savedZones: ['A', 'B', 'C', 'D'] }),
      })
    );
    expect(badRes.status).toBe(400);

    const okRes = await PUT(
      new Request('http://localhost/api/student/building-watch', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          savedZones: ['Dormitory Block A', 'Science Building'],
        }),
      })
    );
    expect(okRes.status).toBe(200);
    expect(mocks.auditLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'student.preferences.saved_zones',
          targetId: 'stu-1',
        }),
      })
    );
  });
});
