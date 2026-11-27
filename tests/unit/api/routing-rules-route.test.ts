import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  listRulesWithDepartments: vi.fn(),
  upsertRule: vi.fn(),
  applyRulesToUnassigned: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/features/routing/services/routing.service', () => ({
  RoutingService: {
    listRulesWithDepartments: mocks.listRulesWithDepartments,
    upsertRule: mocks.upsertRule,
    applyRulesToUnassigned: mocks.applyRulesToUnassigned,
  },
}));

import { GET, PUT } from '@/app/api/admin/routing-rules/route';
import { POST } from '@/app/api/admin/routing-rules/apply/route';

describe('Admin routing-rules endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects non-admin users with 403', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'stu-1', role: 'STUDENT' });

    expect((await GET(new Request('http://localhost/api/admin/routing-rules'))).status).toBe(403);
    expect(
      (
        await PUT(
          new Request('http://localhost/api/admin/routing-rules', {
            method: 'PUT',
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(403);
    expect(
      (await POST(new Request('http://localhost/api/admin/routing-rules/apply', { method: 'POST' }))).status
    ).toBe(403);
  });

  it('loads, saves, and applies routing rules for admins', async () => {
    mocks.getAuthUser.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    mocks.listRulesWithDepartments.mockResolvedValue({
      rules: [{ category: 'ELECTRICITY', departmentId: '11111111-1111-4111-8111-111111111111', autoAssign: true }],
      departments: [],
    });
    mocks.upsertRule.mockResolvedValue({ category: 'ELECTRICITY', autoAssign: true });
    mocks.applyRulesToUnassigned.mockResolvedValue({ routedCount: 3, scannedCount: 4 });

    const getRes = await GET(new Request('http://localhost/api/admin/routing-rules'));
    expect(getRes.status).toBe(200);

    const putRes = await PUT(
      new Request('http://localhost/api/admin/routing-rules', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'ELECTRICITY',
          departmentId: '11111111-1111-4111-8111-111111111111',
          autoAssign: true,
        }),
      })
    );
    expect(putRes.status).toBe(200);

    const postRes = await POST(
      new Request('http://localhost/api/admin/routing-rules/apply', { method: 'POST' })
    );
    const body = await postRes.json();
    expect(postRes.status).toBe(200);
    expect(body.routedCount).toBe(3);
  });
});
