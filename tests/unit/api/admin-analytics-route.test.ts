import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  getAdminOverview: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/features/dashboard/services/dashboard.service', () => ({
  DashboardService: {
    getAdminOverview: mocks.getAdminOverview,
  },
}));

import { GET } from '@/app/api/dashboard/admin/route';

describe('GET /api/dashboard/admin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('denies non-admin users with 403', async () => {
    mocks.getAuthUser.mockResolvedValueOnce({ id: 'stu-1', role: 'STUDENT' });

    const res = await GET(new Request('http://localhost/api/dashboard/admin'));
    expect(res.status).toBe(403);
  });

  it('rejects unsupported range query parameter with 400', async () => {
    mocks.getAuthUser.mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN' });

    const res = await GET(new Request('http://localhost/api/dashboard/admin?range=365d'));
    expect(res.status).toBe(400);
    expect(mocks.getAdminOverview).not.toHaveBeenCalled();
  });

  it('forwards valid range parameter to DashboardService.getAdminOverview', async () => {
    mocks.getAuthUser.mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN' });
    mocks.getAdminOverview.mockResolvedValueOnce({
      dashboard: {},
      analytics: { range: '30d', departmentScorecard: [] },
    });

    const res = await GET(new Request('http://localhost/api/dashboard/admin?range=30d'));
    expect(res.status).toBe(200);
    expect(mocks.getAdminOverview).toHaveBeenCalledWith('30d');
  });
});
