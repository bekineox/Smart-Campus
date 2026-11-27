import type { IssueCategory, Priority } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import type { AuthenticatedUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { notifyDepartmentManagers } from '@/features/notifications/services/notification.service';
import type { UpsertRoutingRuleDto } from '@/shared';

export const CATEGORY_ORDER: IssueCategory[] = [
  'ELECTRICITY',
  'WATER',
  'DORMITORY',
  'CLASSROOM',
  'CAFETERIA',
  'ENVIRONMENT',
  'SECURITY',
];

export const CATEGORY_DEFAULT_DEPT_NAMES: Record<IssueCategory, string[]> = {
  DORMITORY: ['Dormitory', 'Housing', 'Dorm Maintenance'],
  WATER: ['Water', 'Plumbing'],
  ELECTRICITY: ['Electricity', 'Electrical'],
  CLASSROOM: ['Classroom', 'Facilities', 'Maintenance'],
  CAFETERIA: ['Cafeteria', 'Dining'],
  ENVIRONMENT: ['Environment', 'Landscaping', 'Cleaning'],
  SECURITY: ['Security', 'Campus Safety'],
};

export function matchDefaultDepartmentId(
  category: IssueCategory,
  departments: Array<{ id: string; name: string }>
): string | null {
  const candidates = CATEGORY_DEFAULT_DEPT_NAMES[category] ?? [];
  const matched = departments.find((dept) =>
    candidates.some((name) => dept.name.toLowerCase() === name.toLowerCase())
  );
  return matched?.id ?? null;
}

export function getEscalatedPriority(priority: Priority | string): Priority {
  switch (priority) {
    case 'LOW':
      return 'MEDIUM';
    case 'MEDIUM':
      return 'HIGH';
    case 'HIGH':
    case 'CRITICAL':
      return 'CRITICAL';
    default:
      return 'HIGH';
  }
}

export class RoutingService {
  /**
   * Resolves the target department ID for a newly reported category.
   * Respects stored CategoryRoutingRule (including autoAssign=false to hold
   * for manual triage), falling back to default name heuristics when no DB
   * rule has been configured yet.
   */
  static async resolveDepartmentForCategory(category: IssueCategory): Promise<string | null> {
    const rule = await prisma.categoryRoutingRule.findUnique({
      where: { category },
      include: {
        department: { select: { id: true, isOperational: true } },
      },
    });

    if (rule) {
      if (!rule.autoAssign) return null;
      if (rule.department?.isOperational) return rule.department.id;
      return null;
    }

    const operationalDepts = await prisma.department.findMany({
      where: { isOperational: true },
      select: { id: true, name: true },
    });

    return matchDefaultDepartmentId(category, operationalDepts);
  }

  static async listRulesWithDepartments() {
    const [storedRules, operationalDepts] = await Promise.all([
      prisma.categoryRoutingRule.findMany({
        include: {
          department: { select: { id: true, name: true, isOperational: true } },
          updatedBy: { select: { id: true, name: true } },
        },
      }),
      prisma.department.findMany({
        where: { isOperational: true },
        select: { id: true, name: true, isOperational: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const storedMap = new Map(storedRules.map((r) => [r.category, r]));
    const deptNameMap = new Map(operationalDepts.map((d) => [d.id, d.name]));

    const rules = CATEGORY_ORDER.map((category) => {
      const stored = storedMap.get(category);
      if (stored) {
        const effectiveDeptId =
          stored.department?.isOperational ? stored.departmentId : null;
        return {
          category,
          departmentId: effectiveDeptId,
          departmentName: effectiveDeptId ? deptNameMap.get(effectiveDeptId) ?? null : null,
          autoAssign: stored.autoAssign,
          isConfigured: true,
          updatedAt: stored.updatedAt.toISOString(),
          updatedBy: stored.updatedBy?.name ?? null,
        };
      }

      const fallbackId = matchDefaultDepartmentId(category, operationalDepts);
      return {
        category,
        departmentId: fallbackId,
        departmentName: fallbackId ? deptNameMap.get(fallbackId) ?? null : null,
        autoAssign: Boolean(fallbackId),
        isConfigured: false,
        updatedAt: null,
        updatedBy: null,
      };
    });

    return { rules, departments: operationalDepts };
  }

  static async upsertRule(
    actor: AuthenticatedUser,
    input: UpsertRoutingRuleDto,
    req: Request
  ) {
    let departmentName: string | null = null;
    if (input.departmentId) {
      const dept = await prisma.department.findFirst({
        where: { id: input.departmentId, isOperational: true },
        select: { id: true, name: true },
      });
      if (!dept) {
        throw new Error('Selected department must exist and be operational.');
      }
      departmentName = dept.name;
    }

    const existing = await prisma.categoryRoutingRule.findUnique({
      where: { category: input.category as IssueCategory },
      select: { departmentId: true, autoAssign: true },
    });

    const saved = await prisma.categoryRoutingRule.upsert({
      where: { category: input.category as IssueCategory },
      create: {
        category: input.category as IssueCategory,
        departmentId: input.departmentId,
        autoAssign: input.autoAssign,
        updatedById: actor.id,
      },
      update: {
        departmentId: input.departmentId,
        autoAssign: input.autoAssign,
        updatedById: actor.id,
      },
      include: {
        department: { select: { id: true, name: true } },
      },
    });

    await createAuditLog({
      req,
      actor,
      action: 'admin.routing_rule.upsert',
      targetType: 'CategoryRoutingRule',
      targetId: saved.id,
      metadata: {
        title: `${input.category} -> ${departmentName ?? 'Manual Triage'}`,
        before: existing
          ? { departmentId: existing.departmentId, autoAssign: existing.autoAssign }
          : { departmentId: null, autoAssign: false },
        after: { departmentId: saved.departmentId, autoAssign: saved.autoAssign },
      },
    });

    return saved;
  }

  static async applyRulesToUnassigned(actor: AuthenticatedUser, req: Request) {
    const [{ rules }, unassignedIssues] = await Promise.all([
      this.listRulesWithDepartments(),
      prisma.issue.findMany({
        where: {
          assignedDepartmentId: null,
          status: 'REPORTED',
        },
        select: { id: true, title: true, category: true },
      }),
    ]);

    const ruleMap = new Map(
      rules
        .filter((r) => r.autoAssign && r.departmentId)
        .map((r) => [r.category, r.departmentId as string])
    );

    let routedCount = 0;
    for (const issue of unassignedIssues) {
      const targetDeptId = ruleMap.get(issue.category);
      if (!targetDeptId) continue;

      await prisma.issue.update({
        where: { id: issue.id },
        data: {
          assignedDepartmentId: targetDeptId,
          status: 'ASSIGNED',
        },
      });
      routedCount += 1;

      await notifyDepartmentManagers(
        targetDeptId,
        `Auto-routed issue "${issue.title}" has been assigned to your department.`,
        issue.id
      ).catch(() => undefined);
    }

    if (routedCount > 0) {
      await createAuditLog({
        req,
        actor,
        action: 'admin.routing.auto_apply',
        targetType: 'Issue',
        metadata: {
          title: `Auto-routed ${routedCount} unassigned ticket(s)`,
          after: { routedCount, scannedCount: unassignedIssues.length },
        },
      });
    }

    return { routedCount, scannedCount: unassignedIssues.length };
  }
}
