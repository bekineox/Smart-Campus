import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  legacyFindMany: vi.fn(),
  prismaFindMany: vi.fn(),
  prismaCount: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/audit', () => ({
  getAuditLogClient: () => ({
    findMany: mocks.legacyFindMany,
  }),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    auditLog: {
      findMany: mocks.prismaFindMany,
      count: mocks.prismaCount,
    },
  },
}));

import { GET } from '@/app/api/audit-logs/route';

describe('GET /api/audit-logs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects non-admin users with 403', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'staff-1', role: 'STAFF', isManager: true });
    const res = await GET(new Request('http://localhost/api/audit-logs'));
    expect(res.status).toBe(403);
  });

  it('preserves legacy array format when format=paged is omitted', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    mocks.legacyFindMany.mockResolvedValue([{ id: 'log-1', action: 'admin.issue.update' }]);

    const res = await GET(new Request('http://localhost/api/audit-logs?take=10'));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(Array.isArray(body)).toBe(true);
    expect(body[0].id).toBe('log-1');
  });

  it('returns filtered paged response with facets for Audit Log Explorer', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    mocks.prismaFindMany
      .mockResolvedValueOnce([
        {
          id: 'log-1',
          actorId: 'admin-1',
          action: 'admin.issue.update',
          targetType: 'Issue',
          targetId: 'iss-1',
          metadata: {
            before: { status: 'REPORTED', priority: 'LOW' },
            after: { status: 'ASSIGNED', priority: 'HIGH' },
          },
          createdAt: new Date().toISOString(),
          actor: { id: 'admin-1', name: 'Admin', email: 'admin@campus.edu', role: 'ADMIN' },
        },
      ])
      .mockResolvedValueOnce([{ action: 'admin.issue.update' }, { action: 'admin.user.update_scope' }])
      .mockResolvedValueOnce([{ targetType: 'Issue' }, { targetType: 'User' }]);
    mocks.prismaCount.mockResolvedValueOnce(1);

    const res = await GET(
      new Request(
        'http://localhost/api/audit-logs?format=paged&action=admin.issue.update&targetType=Issue&search=iss-1&from=2026-11-01&to=2026-11-30'
      )
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.logs).toHaveLength(1);
    expect(body.totalCount).toBe(1);
    expect(body.facets.actions).toEqual(['admin.issue.update', 'admin.user.update_scope']);
    expect(body.facets.targetTypes).toEqual(['Issue', 'User']);
  });

  it('supports page and limit pagination parameters and returns totalPages', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    mocks.prismaFindMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    mocks.prismaCount.mockResolvedValueOnce(135);

    const res = await GET(
      new Request('http://localhost/api/audit-logs?format=paged&page=2&limit=50')
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(mocks.prismaFindMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        take: 50,
        skip: 50,
      })
    );
    expect(body.page).toBe(2);
    expect(body.limit).toBe(50);
    expect(body.totalCount).toBe(135);
    expect(body.totalPages).toBe(3);
  });
});
