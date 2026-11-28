import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  scheduleFindMany: vi.fn(),
  scheduleUpdateMany: vi.fn(),
  issueCreate: vi.fn(),
  userFindFirst: vi.fn(),
  transaction: vi.fn(),
  createNotification: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    preventiveSchedule: {
      findMany: mocks.scheduleFindMany,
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

import { PreventiveService } from '@/features/preventive/services/preventive.service';

describe('PreventiveService.runDueSchedules', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
    mocks.transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        preventiveSchedule: { updateMany: mocks.scheduleUpdateMany },
        issue: { create: mocks.issueCreate },
      })
    );
  });

  it('atomically claims due schedules and generates [PM] issues once', async () => {
    mocks.scheduleFindMany.mockResolvedValue([
      {
        id: 'pm-1',
        title: 'Dorm HVAC Filter Check',
        description: 'Inspect and swap corridor air filters.',
        category: 'ELECTRICITY',
        priority: 'HIGH',
        location: 'Dormitory Block A, Floor 2',
        latitude: 9.035,
        longitude: 38.761,
        departmentId: 'dept-elec',
        assignedStaffId: 'tech-1',
        createdById: 'mgr-1',
        intervalDays: 30,
      },
      {
        id: 'pm-2',
        title: 'Already Claimed By Concurrent Request',
        description: 'Concurrent run check.',
        category: 'WATER',
        priority: 'MEDIUM',
        location: 'Main Library',
        latitude: null,
        longitude: null,
        departmentId: 'dept-water',
        assignedStaffId: null,
        createdById: 'mgr-1',
        intervalDays: 14,
      },
    ]);

    mocks.scheduleUpdateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });

    mocks.issueCreate.mockResolvedValue({
      id: 'issue-pm-1',
      title: '[PM] Dorm HVAC Filter Check',
    });

    const res = await PreventiveService.runDueSchedules();
    expect(res.processedCount).toBe(1);
    expect(res.createdIssueIds).toEqual(['issue-pm-1']);
    expect(mocks.issueCreate).toHaveBeenCalledTimes(1);
    expect(mocks.createNotification).toHaveBeenCalledWith(
      'tech-1',
      expect.stringContaining('[PM] Dorm HVAC Filter Check'),
      'issue-pm-1'
    );
  });
});
