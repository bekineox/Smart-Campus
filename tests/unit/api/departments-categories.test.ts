import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const fns = {
    getAuthUser: vi.fn(),
    createAuditLog: vi.fn(),
    departmentFindFirst: vi.fn(),
    departmentFindUnique: vi.fn(),
    departmentFindMany: vi.fn(),
    departmentCreate: vi.fn(),
    departmentUpdate: vi.fn(),
    departmentDelete: vi.fn(),
    routingRuleFindUnique: vi.fn(),
    routingRuleFindMany: vi.fn(),
    routingRuleCreate: vi.fn(),
    routingRuleUpsert: vi.fn(),
    routingRuleUpdate: vi.fn(),
    routingRuleDeleteMany: vi.fn(),
    issueGroupBy: vi.fn(),
    issueFindMany: vi.fn(),
    issueUpdateMany: vi.fn(),
    userFindMany: vi.fn(),
    slaPolicyFindUnique: vi.fn(),
    auditLogFindMany: vi.fn(),
    preventiveUpdateMany: vi.fn(),
  };

  const prismaMock = {
    department: {
      findFirst: fns.departmentFindFirst,
      findUnique: fns.departmentFindUnique,
      findMany: fns.departmentFindMany,
      create: fns.departmentCreate,
      update: fns.departmentUpdate,
      delete: fns.departmentDelete,
    },
    categoryRoutingRule: {
      findUnique: fns.routingRuleFindUnique,
      findMany: fns.routingRuleFindMany,
      create: fns.routingRuleCreate,
      upsert: fns.routingRuleUpsert,
      update: fns.routingRuleUpdate,
      deleteMany: fns.routingRuleDeleteMany,
    },
    issue: {
      groupBy: fns.issueGroupBy,
      findMany: fns.issueFindMany,
      updateMany: fns.issueUpdateMany,
    },
    user: {
      findMany: fns.userFindMany,
    },
    slaPolicy: {
      findUnique: fns.slaPolicyFindUnique,
    },
    auditLog: {
      findMany: fns.auditLogFindMany,
    },
    preventiveSchedule: {
      updateMany: fns.preventiveUpdateMany,
    },
    $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(prismaMock)),
  };

  return { ...fns, prismaMock };
});

vi.mock('@/lib/prisma', () => ({
  prisma: mocks.prismaMock,
}));

vi.mock('@/lib/auth', () => ({
  getAuthUser: mocks.getAuthUser,
}));

vi.mock('@/lib/audit', () => ({
  createAuditLog: mocks.createAuditLog,
}));

import { GET as getCategories } from '@/app/api/categories/route';
import { POST as createDepartment } from '@/app/api/users/departments/route';
import {
  GET as getDepartmentWorkload,
  PATCH as updateDepartment,
} from '@/app/api/users/departments/[id]/route';

describe('Dynamic department & category synchronization APIs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auditLogFindMany.mockResolvedValue([]);
    mocks.getAuthUser.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@university.edu',
      role: 'ADMIN',
      name: 'System Admin',
      isManager: false,
      departmentId: null,
    });
    mocks.createAuditLog.mockResolvedValue(undefined);
  });

  it('auto-registers a CategoryRoutingRule when an admin creates a new operational department like Lab', async () => {
    mocks.departmentFindFirst.mockResolvedValue(null);
    mocks.departmentCreate.mockResolvedValue({
      id: 'dept-lab',
      name: 'Lab',
      isOperational: true,
    });
    mocks.routingRuleFindUnique.mockResolvedValue(null);
    mocks.routingRuleCreate.mockResolvedValue({ id: 'rule-lab' });

    const req = new Request('http://localhost/api/users/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Lab' }),
    });

    const res = await createDepartment(req);
    expect(res.status).toBe(201);
    expect(mocks.routingRuleCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        category: 'LAB',
        departmentId: 'dept-lab',
        autoAssign: true,
      }),
    });
  });

  it('propagates department rename globally across CategoryRoutingRule, Issue, and PreventiveSchedule', async () => {
    mocks.departmentFindUnique.mockResolvedValue({
      id: 'dept-lab',
      name: 'Lab',
      isOperational: true,
    });
    mocks.departmentFindFirst.mockResolvedValue(null);
    mocks.departmentUpdate.mockResolvedValue({
      id: 'dept-lab',
      name: 'Science Labs',
      isOperational: true,
    });
    mocks.routingRuleFindUnique
      .mockResolvedValueOnce(null) // no conflict for SCIENCE_LABS
      .mockResolvedValueOnce({ id: 'rule-lab', departmentId: 'dept-lab' });

    const req = new Request('http://localhost/api/users/departments/dept-lab', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Science Labs' }),
    });

    const res = await updateDepartment(req, {
      params: Promise.resolve({ id: 'dept-lab' }),
    });
    expect(res.status).toBe(200);
    expect(mocks.issueUpdateMany).toHaveBeenCalledWith({
      where: { category: 'LAB' },
      data: { category: 'SCIENCE_LABS' },
    });
    expect(mocks.preventiveUpdateMany).toHaveBeenCalledWith({
      where: { category: 'LAB' },
      data: { category: 'SCIENCE_LABS' },
    });
    expect(mocks.routingRuleUpdate).toHaveBeenCalledWith({
      where: { id: 'rule-lab' },
      data: expect.objectContaining({ category: 'SCIENCE_LABS' }),
    });
  });

  it('includes newly created operational departments in GET /api/categories', async () => {
    mocks.departmentFindMany.mockResolvedValue([
      { id: 'dept-elec', name: 'Electricity', isOperational: true },
      { id: 'dept-lab', name: 'Lab', isOperational: true },
    ]);
    mocks.routingRuleFindMany.mockResolvedValue([]);
    mocks.issueGroupBy.mockResolvedValue([]);

    const res = await getCategories();
    expect(res.status).toBe(200);
    const data = await res.json();
    const lab = data.reportable.find((c: { value: string }) => c.value === 'LAB');
    expect(lab).toEqual(
      expect.objectContaining({
        value: 'LAB',
        label: 'Lab',
        departmentId: 'dept-lab',
        isOperational: true,
      })
    );
  });

  it('returns detailed workload summary, staff roster, and queue for GET /api/users/departments/[id]', async () => {
    mocks.departmentFindUnique.mockResolvedValue({
      id: 'dept-dorm',
      name: 'Dormitory',
      isOperational: true,
    });
    mocks.userFindMany.mockResolvedValue([
      {
        id: 'staff-1',
        name: 'Dorm Lead',
        email: 'lead@university.edu',
        isManager: true,
        isActive: true,
        availability: 'AVAILABLE',
        specialty: 'Locks',
      },
    ]);
    const now = new Date();
    mocks.issueFindMany.mockResolvedValue([
      {
        id: 'issue-1',
        title: 'Dorm sink leak',
        category: 'DORMITORY',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        location: 'Dorm A',
        assignedStaffId: 'staff-1',
        createdAt: now,
        updatedAt: now,
        rating: null,
        affectedStudentsCount: 5,
        author: { id: 'stu-1', name: 'Alice' },
        assignedStaff: { id: 'staff-1', name: 'Dorm Lead', availability: 'AVAILABLE' },
      },
    ]);
    mocks.routingRuleFindMany.mockResolvedValue([
      { category: 'DORMITORY', autoAssign: true },
    ]);
    mocks.slaPolicyFindUnique.mockResolvedValue(null);

    const res = await getDepartmentWorkload(
      new Request('http://localhost/api/users/departments/dept-dorm'),
      { params: Promise.resolve({ id: 'dept-dorm' }) }
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.department.name).toBe('Dormitory');
    expect(body.summary).toEqual(
      expect.objectContaining({
        totalIssues: 1,
        openIssues: 1,
        staffCount: 1,
        activeStaffCount: 1,
      })
    );
    expect(body.staffWorkload[0].activeCount).toBe(1);
    expect(body.issues).toHaveLength(1);
  });
});
