import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  userFindFirst: vi.fn(),
  runDueSchedules: vi.fn(),
  runWatchdogSweep: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findFirst: mocks.userFindFirst,
    },
  },
}));

vi.mock('@/features/preventive/services/preventive.service', () => ({
  PreventiveService: {
    runDueSchedules: mocks.runDueSchedules,
  },
}));

vi.mock('@/features/routing/services/sla-policy.service', () => ({
  SlaPolicyService: {
    runWatchdogSweep: mocks.runWatchdogSweep,
  },
}));

import { GET, POST } from '@/app/api/cron/maintenance/route';

describe('/api/cron/maintenance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = 'test-cron-secret';
    mocks.runDueSchedules.mockResolvedValue({ processedCount: 2, createdIssueIds: ['i-1', 'i-2'] });
    mocks.runWatchdogSweep.mockResolvedValue({ escalatedCount: 1, verificationAutoClosedCount: 0 });
  });

  it('rejects unauthenticated requests without valid CRON_SECRET', async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    const req = new NextRequest('http://localhost/api/cron/maintenance');
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it('executes both PM due schedules and SLA watchdog sweep with valid CRON_SECRET', async () => {
    mocks.userFindFirst.mockResolvedValue({
      id: 'adm-1',
      email: 'admin@campus.edu',
      name: 'Admin',
      role: 'ADMIN',
    });

    const req = new NextRequest('http://localhost/api/cron/maintenance', {
      headers: { Authorization: 'Bearer test-cron-secret' },
    });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.ok).toBe(true);
    expect(body.preventive.processedCount).toBe(2);
    expect(body.sla.escalatedCount).toBe(1);
    expect(mocks.runDueSchedules).toHaveBeenCalledTimes(1);
    expect(mocks.runWatchdogSweep).toHaveBeenCalledTimes(1);
  });

  it('allows authenticated ADMIN manual POST trigger', async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: 'adm-2',
      email: 'admin2@campus.edu',
      name: 'Admin 2',
      role: 'ADMIN',
    });

    const req = new NextRequest('http://localhost/api/cron/maintenance', {
      method: 'POST',
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mocks.runWatchdogSweep).toHaveBeenCalledTimes(1);
  });
});
