import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  ruleFindUnique: vi.fn(),
  ruleFindMany: vi.fn(),
  ruleUpsert: vi.fn(),
  deptFindMany: vi.fn(),
  deptFindFirst: vi.fn(),
  issueFindMany: vi.fn(),
  issueUpdate: vi.fn(),
  createAuditLog: vi.fn(),
  notifyDepartmentManagers: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    categoryRoutingRule: {
      findUnique: mocks.ruleFindUnique,
      findMany: mocks.ruleFindMany,
      upsert: mocks.ruleUpsert,
    },
    department: {
      findMany: mocks.deptFindMany,
      findFirst: mocks.deptFindFirst,
    },
    issue: {
      findMany: mocks.issueFindMany,
      update: mocks.issueUpdate,
    },
  },
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog: mocks.createAuditLog,
}));

vi.mock('@/features/notifications/services/notification.service', () => ({
  notifyDepartmentManagers: mocks.notifyDepartmentManagers,
}));

import {
  getEscalatedPriority,
  matchDefaultDepartmentId,
  RoutingService,
} from '@/features/routing/services/routing.service';

describe('RoutingService & escalation helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createAuditLog.mockResolvedValue(null);
    mocks.notifyDepartmentManagers.mockResolvedValue(undefined);
  });

  it('escalates priority levels step by step', () => {
    expect(getEscalatedPriority('LOW')).toBe('MEDIUM');
    expect(getEscalatedPriority('MEDIUM')).toBe('HIGH');
    expect(getEscalatedPriority('HIGH')).toBe('CRITICAL');
    expect(getEscalatedPriority('CRITICAL')).toBe('CRITICAL');
  });

  it('resolves category using stored DB rule before heuristic fallback and respects manual hold', async () => {
    // Stored rule active -> returns rule's department
    mocks.ruleFindUnique.mockResolvedValueOnce({
      category: 'ELECTRICITY',
      autoAssign: true,
      department: { id: 'dept-elec-custom', isOperational: true },
    });
    expect(await RoutingService.resolveDepartmentForCategory('ELECTRICITY')).toBe('dept-elec-custom');

    // Stored rule paused (autoAssign=false) -> holds for manual triage (null)
    mocks.ruleFindUnique.mockResolvedValueOnce({
      category: 'WATER',
      autoAssign: false,
      department: { id: 'dept-water', isOperational: true },
    });
    expect(await RoutingService.resolveDepartmentForCategory('WATER')).toBeNull();

    // No stored rule -> falls back to operational department heuristic match
    mocks.ruleFindUnique.mockResolvedValueOnce(null);
    mocks.deptFindMany.mockResolvedValueOnce([
      { id: 'dept-1', name: 'Electrical' },
      { id: 'dept-2', name: 'Plumbing' },
    ]);
    expect(await RoutingService.resolveDepartmentForCategory('WATER')).toBe('dept-2');

    expect(
      matchDefaultDepartmentId('SECURITY', [{ id: 'sec-1', name: 'Campus Safety' }])
    ).toBe('sec-1');
  });

  it('auto-routes unassigned tickets matching enabled rules and writes audit log', async () => {
    mocks.ruleFindMany.mockResolvedValue([
      {
        category: 'ELECTRICITY',
        departmentId: 'dept-elec',
        autoAssign: true,
        updatedAt: new Date(),
        department: { id: 'dept-elec', name: 'Electrical', isOperational: true },
        updatedBy: null,
      },
    ]);
    mocks.deptFindMany.mockResolvedValue([{ id: 'dept-elec', name: 'Electrical', isOperational: true }]);
    mocks.issueFindMany.mockResolvedValue([
      { id: 'iss-1', title: 'Flickering lab light', category: 'ELECTRICITY' },
      { id: 'iss-2', title: 'Cafeteria table broken', category: 'CAFETERIA' },
    ]);
    mocks.issueUpdate.mockResolvedValue({});

    const result = await RoutingService.applyRulesToUnassigned(
      { id: 'admin-1', name: 'Admin', email: 'admin@campus.edu', role: 'ADMIN' },
      new Request('http://localhost/api/admin/routing-rules/apply', { method: 'POST' })
    );

    expect(result).toEqual({ routedCount: 1, scannedCount: 2 });
    expect(mocks.issueUpdate).toHaveBeenCalledTimes(1);
    expect(mocks.createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'admin.routing.auto_apply' })
    );
  });
});
