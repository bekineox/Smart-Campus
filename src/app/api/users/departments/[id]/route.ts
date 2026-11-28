import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import {
  findCoreCategoryForDepartmentName,
  isCoreCategory,
  toCategoryKey,
} from '@/features/issues/utils/categories';
import { getSlaInfo, slaPolicyToTargetMap } from '@/features/issues/utils/sla';
import { getLoadLevel } from '@/features/departments/utils/staff-workload';
import { getLatestBlockersForIssues } from '@/features/issues/services/work-blocker.service';
import { isBlockerEligibleStatus } from '@/features/issues/utils/work-blocker';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const department = await prisma.department.findUnique({
      where: { id },
      select: { id: true, name: true, isOperational: true },
    });

    if (!department) {
      return NextResponse.json(
        { message: `Department with ID ${id} not found` },
        { status: 404 }
      );
    }

    const [staffMembers, rawIssues, routingRules, slaPolicy] = await Promise.all([
      prisma.user.findMany({
        where: { departmentId: id, role: 'STAFF' },
        select: {
          id: true,
          name: true,
          email: true,
          isManager: true,
          isActive: true,
          availability: true,
          specialty: true,
        },
        orderBy: [{ isManager: 'desc' }, { name: 'asc' }],
      }),
      prisma.issue.findMany({
        where: { assignedDepartmentId: id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          category: true,
          status: true,
          priority: true,
          location: true,
          assignedStaffId: true,
          createdAt: true,
          updatedAt: true,
          rating: true,
          affectedStudentsCount: true,
          author: { select: { id: true, name: true } },
          assignedStaff: { select: { id: true, name: true, availability: true } },
        },
      }),
      prisma.categoryRoutingRule.findMany({
        where: { departmentId: id },
        select: { category: true, autoAssign: true },
        orderBy: { category: 'asc' },
      }),
      prisma.slaPolicy.findUnique({ where: { id: 'default' } }),
    ]);

    const slaTargets = slaPolicyToTargetMap(slaPolicy);
    const openIssues = rawIssues.filter(
      (i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED'
    );
    const blockerMap = await getLatestBlockersForIssues(openIssues.map((i) => i.id));

    let resolvedCount = 0;
    let overdueCount = 0;
    let dueSoonCount = 0;
    let unassignedCount = 0;
    let slaTrackedTotal = 0;
    let slaOnTimeCount = 0;
    let totalResolutionMs = 0;

    const staffActiveCounts = new Map<string, number>();
    const staffOverdueCounts = new Map<string, number>();
    const staffResolvedCounts = new Map<string, number>();

    const issues = rawIssues.map((issue) => {
      const sla = getSlaInfo(
        {
          priority: issue.priority,
          status: issue.status,
          createdAt: issue.createdAt,
          updatedAt: issue.updatedAt,
        },
        slaTargets
      );

      const isClosed = issue.status === 'RESOLVED' || issue.status === 'REJECTED';
      if (issue.status === 'RESOLVED') {
        resolvedCount += 1;
        const duration = Math.max(
          0,
          issue.updatedAt.getTime() - issue.createdAt.getTime()
        );
        totalResolutionMs += duration;
        slaTrackedTotal += 1;
        if (issue.updatedAt.getTime() <= sla.dueAt.getTime()) {
          slaOnTimeCount += 1;
        }
        if (issue.assignedStaffId) {
          staffResolvedCounts.set(
            issue.assignedStaffId,
            (staffResolvedCounts.get(issue.assignedStaffId) ?? 0) + 1
          );
        }
      } else if (!isClosed) {
        if (!issue.assignedStaffId) {
          unassignedCount += 1;
        } else {
          staffActiveCounts.set(
            issue.assignedStaffId,
            (staffActiveCounts.get(issue.assignedStaffId) ?? 0) + 1
          );
        }

        if (sla.state === 'overdue') {
          overdueCount += 1;
          slaTrackedTotal += 1;
          if (issue.assignedStaffId) {
            staffOverdueCounts.set(
              issue.assignedStaffId,
              (staffOverdueCounts.get(issue.assignedStaffId) ?? 0) + 1
            );
          }
        } else if (sla.state === 'due-soon') {
          dueSoonCount += 1;
          slaTrackedTotal += 1;
          slaOnTimeCount += 1;
        } else if (sla.state === 'on-track' || sla.state === 'verification') {
          slaTrackedTotal += 1;
          slaOnTimeCount += 1;
        }
      }

      return {
        id: issue.id,
        title: issue.title,
        category: issue.category,
        status: issue.status,
        priority: issue.priority,
        location: issue.location,
        assignedStaffId: issue.assignedStaffId,
        assignedStaff: issue.assignedStaff,
        author: issue.author,
        affectedStudentsCount: issue.affectedStudentsCount,
        rating: issue.rating,
        createdAt: issue.createdAt.toISOString(),
        updatedAt: issue.updatedAt.toISOString(),
        sla: {
          state: sla.state,
          statusText: sla.statusText,
          detailText: sla.detailText,
          dueLabel: sla.dueLabel,
          targetLabel: sla.targetLabel,
          progressPercent: sla.progressPercent,
        },
        blocker: isBlockerEligibleStatus(issue.status)
          ? blockerMap.get(issue.id) ?? null
          : null,
      };
    });

    const staffWorkload = staffMembers.map((member) => {
      const activeCount = staffActiveCounts.get(member.id) ?? 0;
      const memberOverdue = staffOverdueCounts.get(member.id) ?? 0;
      const memberResolved = staffResolvedCounts.get(member.id) ?? 0;
      return {
        id: member.id,
        name: member.name,
        email: member.email,
        isManager: member.isManager,
        isActive: member.isActive,
        availability: member.availability,
        specialty: member.specialty,
        activeCount,
        overdueCount: memberOverdue,
        resolvedCount: memberResolved,
        loadLevel: getLoadLevel(activeCount),
      };
    });

    const activeStaffCount = staffMembers.filter(
      (m) => m.isActive && m.availability !== 'OFF_DUTY'
    ).length;

    const avgResolutionHours =
      resolvedCount > 0
        ? Math.round((totalResolutionMs / resolvedCount / (1000 * 60 * 60)) * 10) / 10
        : 0;

    const slaComplianceRate =
      slaTrackedTotal > 0 ? Math.round((slaOnTimeCount / slaTrackedTotal) * 100) : 100;

    return NextResponse.json({
      department,
      summary: {
        totalIssues: rawIssues.length,
        openIssues: openIssues.length,
        resolvedIssues: resolvedCount,
        unassignedIssues: unassignedCount,
        overdueCount,
        dueSoonCount,
        slaComplianceRate,
        avgResolutionHours,
        staffCount: staffMembers.length,
        activeStaffCount,
      },
      staffWorkload,
      routingRules,
      issues,
    });
  } catch {
    return NextResponse.json(
      { message: 'Failed to load department workload' },
      { status: 500 }
    );
  }
}

const UpdateDepartmentSchema = z
  .object({
    name: z.string().trim().min(2, 'Department name is required').max(80).optional(),
    isOperational: z.boolean().optional(),
  })
  .strict()
  .refine((data) => data.name !== undefined || data.isOperational !== undefined, {
    message: 'Provide a department name or operational flag to update',
  });

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = UpdateDepartmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Validation failed', errors: parsed.error.errors },
        { status: 400 }
      );
    }

    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ message: `Department with ID ${id} not found` }, { status: 404 });
    }

    const nextName = parsed.data.name ?? existing.name;
    const nextOperational = parsed.data.isOperational ?? existing.isOperational;

    if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicate = await prisma.department.findFirst({
        where: {
          id: { not: id },
          name: { equals: nextName, mode: 'insensitive' },
        },
        select: { id: true },
      });
      if (duplicate) {
        return NextResponse.json(
          { message: 'Another department with this name already exists' },
          { status: 400 }
        );
      }
    }

    const oldCore = findCoreCategoryForDepartmentName(existing.name);
    const oldKey = oldCore ?? toCategoryKey(existing.name);
    const newCore = findCoreCategoryForDepartmentName(nextName);
    const newKey = newCore ?? toCategoryKey(nextName);

    const updated = await prisma.$transaction(async (tx) => {
      const dept = await tx.department.update({
        where: { id },
        data: {
          name: nextName,
          isOperational: nextOperational,
        },
      });

      if (nextName !== existing.name) {
        if (oldCore) {
          await tx.categoryRoutingRule.upsert({
            where: { category: oldCore },
            create: {
              category: oldCore,
              departmentId: id,
              autoAssign: nextOperational,
              updatedById: user.id,
            },
            update: {
              departmentId: id,
              autoAssign: nextOperational,
              updatedById: user.id,
            },
          });
        } else if (oldKey && newKey && oldKey !== newKey && !isCoreCategory(newKey)) {
          const conflictingRule = await tx.categoryRoutingRule.findUnique({
            where: { category: newKey },
            select: { id: true, departmentId: true },
          });

          if (!conflictingRule || conflictingRule.departmentId === id) {
            await tx.issue.updateMany({
              where: { category: oldKey },
              data: { category: newKey },
            });
            await tx.preventiveSchedule.updateMany({
              where: { category: oldKey },
              data: { category: newKey },
            });

            if (conflictingRule) {
              await tx.categoryRoutingRule.deleteMany({
                where: { category: oldKey, departmentId: id },
              });
            } else {
              const oldRule = await tx.categoryRoutingRule.findUnique({
                where: { category: oldKey },
                select: { id: true, departmentId: true },
              });
              if (oldRule && oldRule.departmentId === id) {
                await tx.categoryRoutingRule.update({
                  where: { id: oldRule.id },
                  data: {
                    category: newKey,
                    autoAssign: nextOperational,
                    updatedById: user.id,
                  },
                });
              } else {
                await tx.categoryRoutingRule.create({
                  data: {
                    category: newKey,
                    departmentId: id,
                    autoAssign: nextOperational,
                    updatedById: user.id,
                  },
                });
              }
            }
          }
        }
      }

      return dept;
    });

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.department.update',
      targetType: 'Department',
      targetId: id,
      metadata: {
        title: `${existing.name} -> ${updated.name}`,
        before: { name: existing.name, isOperational: existing.isOperational },
        after: { name: updated.name, isOperational: updated.isOperational },
      },
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { message: 'Failed to update department' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const department = await prisma.department.findUnique({
      where: { id },
      include: {
        _count: {
          select: { staff: true, issues: true },
        },
      },
    });

    if (!department) {
      return NextResponse.json({ message: `Department with ID ${id} not found` }, { status: 404 });
    }

    if (department._count.staff > 0 || department._count.issues > 0) {
      return NextResponse.json(
        { message: 'Cannot delete a department that still has staff or issue history.' },
        { status: 400 }
      );
    }

    const deleted = await prisma.$transaction(async (tx) => {
      await tx.categoryRoutingRule.deleteMany({
        where: { departmentId: id },
      });
      return tx.department.delete({
        where: { id },
      });
    });

    await createAuditLog({
      req,
      actor: user,
      action: 'admin.department.delete',
      targetType: 'Department',
      targetId: id,
      metadata: { name: department.name, isOperational: department.isOperational },
    });

    return NextResponse.json(deleted);
  } catch {
    return NextResponse.json(
      { message: 'Failed to delete department' },
      { status: 500 }
    );
  }
}
