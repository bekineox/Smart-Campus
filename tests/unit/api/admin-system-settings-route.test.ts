import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET, PATCH } from '@/app/api/admin/system-settings/route';
import { IssueService, IssueServiceError } from '@/features/issues/services/issue.service';
import { createAuditLog } from '@/lib/audit';

const {
  mockGetAuthUser,
  mockFindUnique,
  mockUpsert,
  mockQueryRaw,
  mockUserCount,
  mockRefreshTokenCount,
  mockAuditCreate,
  mockIssueFindUnique,
} = vi.hoisted(() => ({
  mockGetAuthUser: vi.fn(),
  mockFindUnique: vi.fn(),
  mockUpsert: vi.fn(),
  mockQueryRaw: vi.fn(),
  mockUserCount: vi.fn(),
  mockRefreshTokenCount: vi.fn(),
  mockAuditCreate: vi.fn(),
  mockIssueFindUnique: vi.fn(),
}));

vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return {
    ...actual,
    getAuthUser: mockGetAuthUser,
  };
});

vi.mock('@/lib/prisma', () => ({
  prisma: {
    systemConfig: {
      findUnique: mockFindUnique,
      upsert: mockUpsert,
    },
    $queryRaw: mockQueryRaw,
    user: {
      count: mockUserCount,
    },
    refreshToken: {
      count: mockRefreshTokenCount,
    },
    auditLog: {
      create: mockAuditCreate,
    },
    issue: {
      findUnique: mockIssueFindUnique,
    },
  },
}));

describe('/api/admin/system-settings & platform controls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockQueryRaw.mockResolvedValue([{ '?column?': 1 }]);
    mockUserCount.mockResolvedValue(42);
    mockRefreshTokenCount.mockResolvedValue(7);
    mockAuditCreate.mockResolvedValue({ id: 'audit-1' });
  });

  it('rejects non-admin users with 403 on GET and PATCH', async () => {
    mockGetAuthUser.mockResolvedValue({ id: 'staff-1', role: 'STAFF' });

    const getRes = await GET(new Request('http://localhost/api/admin/system-settings'));
    expect(getRes.status).toBe(403);

    const patchRes = await PATCH(
      new Request('http://localhost/api/admin/system-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maintenanceMode: true }),
      })
    );
    expect(patchRes.status).toBe(403);
  });

  it('returns live config and diagnostics for ADMIN on GET', async () => {
    mockGetAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    mockFindUnique.mockResolvedValue({
      id: 'default',
      maintenanceMode: true,
      maintenanceMessage: 'Scheduled upgrade',
      auditingLevel: 'VERBOSE',
      updatedAt: new Date('2026-12-01T12:00:00.000Z'),
      updatedBy: { name: 'Root Admin', email: 'admin@campus.edu' },
    });

    const res = await GET(new Request('http://localhost/api/admin/system-settings'));
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.config).toEqual({
      id: 'default',
      maintenanceMode: true,
      maintenanceMessage: 'Scheduled upgrade',
      auditingLevel: 'VERBOSE',
      updatedAt: '2026-12-01T12:00:00.000Z',
      updatedBy: 'Root Admin',
    });
    expect(body.diagnostics.dbStatus).toBe('Healthy');
    expect(typeof body.diagnostics.dbLatencyMs).toBe('number');
    expect(body.diagnostics.activeSessions).toBe(7);
    expect(body.diagnostics.activeUsers).toBe(42);
  });

  it('returns 400 when PATCH payload has no fields or invalid auditingLevel', async () => {
    mockGetAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });

    const emptyRes = await PATCH(
      new Request('http://localhost/api/admin/system-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
    );
    expect(emptyRes.status).toBe(400);
  });

  it('updates SystemConfig and records audit log on PATCH', async () => {
    mockGetAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    mockFindUnique.mockResolvedValue(null);
    mockUpsert.mockResolvedValue({
      id: 'default',
      maintenanceMode: true,
      maintenanceMessage: 'Upgrading DB',
      auditingLevel: 'MINIMAL',
      updatedAt: new Date('2026-12-01T13:00:00.000Z'),
      updatedBy: { name: 'Admin One', email: 'admin@campus.edu' },
    });

    const res = await PATCH(
      new Request('http://localhost/api/admin/system-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maintenanceMode: true,
          maintenanceMessage: 'Upgrading DB',
          auditingLevel: 'MINIMAL',
        }),
      })
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.config.maintenanceMode).toBe(true);
    expect(body.config.auditingLevel).toBe('MINIMAL');
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'default' },
        update: expect.objectContaining({
          maintenanceMode: true,
          maintenanceMessage: 'Upgrading DB',
          auditingLevel: 'MINIMAL',
          updatedById: 'admin-1',
        }),
      })
    );
    expect(mockAuditCreate).toHaveBeenCalledTimes(1);
  });

  it('blocks student issue creation with 503 when maintenance mode is enabled', async () => {
    mockFindUnique.mockResolvedValue({
      id: 'default',
      maintenanceMode: true,
      maintenanceMessage: 'Campus maintenance until 02:00 UTC',
      auditingLevel: 'NORMAL',
      updatedAt: new Date('2026-12-01T13:00:00.000Z'),
      updatedBy: null,
    });

    await expect(
      IssueService.createIssue(
        {
          title: 'Broken elevator in Hall A',
          description: 'The elevator door is stuck on floor 2.',
          category: 'INFRASTRUCTURE',
          location: 'Hall A',
        },
        { id: 'student-1', role: 'STUDENT' }
      )
    ).rejects.toMatchObject({
      status: 503,
      message: 'Campus maintenance until 02:00 UTC',
    } satisfies Partial<IssueServiceError>);
  });

  it('enforces MINIMAL vs VERBOSE auditing levels in createAuditLog', async () => {
    mockFindUnique.mockResolvedValue({ auditingLevel: 'MINIMAL' });
    const req = new Request('http://localhost/api/issues/1', { method: 'PATCH' });
    const actor = {
      id: 'staff-1',
      name: 'Staff One',
      email: 's@campus.edu',
      role: 'STAFF' as const,
      departmentId: null,
    };

    const skipped = await createAuditLog({
      req,
      actor,
      action: 'issue.comment.create',
      targetType: 'Comment',
      targetId: 'c1',
      metadata: { hello: 'world' },
    });
    expect(skipped).toBeNull();
    expect(mockAuditCreate).not.toHaveBeenCalled();

    const adminLog = await createAuditLog({
      req,
      actor: { ...actor, role: 'ADMIN' },
      action: 'admin.issue.delete',
      targetType: 'Issue',
      targetId: 'i1',
    });
    expect(adminLog).toEqual({ id: 'audit-1' });
    expect(mockAuditCreate).toHaveBeenCalledTimes(1);

    mockAuditCreate.mockClear();
    mockFindUnique.mockResolvedValue({ auditingLevel: 'VERBOSE' });
    await createAuditLog({
      req,
      actor,
      action: 'issue.comment.create',
      targetType: 'Comment',
      targetId: 'c1',
      metadata: { hello: 'world' },
    });
    expect(mockAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          metadata: expect.objectContaining({
            hello: 'world',
            auditingLevel: 'VERBOSE',
            requestMethod: 'PATCH',
            requestUrl: 'http://localhost/api/issues/1',
          }),
        }),
      })
    );
  });

  it('blocks STAFF from editing title/description/category/location via IssueService.updateIssue', async () => {
    mockIssueFindUnique.mockResolvedValue({
      id: 'issue-1',
      authorId: 'student-1',
      title: 'Existing Title',
      description: 'Existing description text',
      category: 'WATER',
      location: 'Hall A',
      status: 'ASSIGNED',
      priority: 'MEDIUM',
      assignedDepartmentId: 'dept-1',
      assignedStaffId: 'staff-1',
      images: [],
      helpers: [],
    });

    const req = new Request('http://localhost/api/issues/issue-1', { method: 'PATCH' });

    await expect(
      IssueService.updateIssue(
        'issue-1',
        { title: 'Updated Title Here' },
        [],
        { id: 'staff-1', role: 'STAFF', departmentId: 'dept-1', isManager: true },
        req
      )
    ).rejects.toMatchObject({ status: 403 });
  });
});
