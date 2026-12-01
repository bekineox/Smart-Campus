import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { getSlaInfo, slaPolicyToTargetMap } from '@/features/issues/utils/sla';
import { getLoadLevel, type StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import type { StaffAvailability } from '@/shared';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  if (user.role === 'STAFF' && !user.isManager) {
    return NextResponse.json(
      { message: 'Only department managers can list department staff.' },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const requestedDeptId = searchParams.get('departmentId');
  const includeManagers =
    searchParams.get('includeManagers') === 'true' || user.role === 'ADMIN';
  const targetDepartmentId =
    user.role === 'ADMIN' ? requestedDeptId || user.departmentId : user.departmentId;

  if (!targetDepartmentId) {
    return NextResponse.json([]);
  }

  const slaPolicyClient = (
    prisma as unknown as {
      slaPolicy?: {
        findUnique: (args: { where: { id: string } }) => Promise<{
          criticalHours: number;
          highHours: number;
          mediumHours: number;
          lowHours: number;
        } | null>;
      };
    }
  ).slaPolicy;

  const [staff, slaPolicy] = await Promise.all([
    prisma.user.findMany({
      where: {
        role: 'STAFF',
        departmentId: targetDepartmentId,
        ...(includeManagers ? {} : { isManager: false }),
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        isManager: true,
        availability: true,
        specialty: true,
        assignedIssues: {
          where: {
            status: { notIn: ['RESOLVED', 'REJECTED'] },
          },
          select: {
            id: true,
            status: true,
            priority: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        helpingIssues: {
          where: {
            issue: {
              status: { notIn: ['RESOLVED', 'REJECTED'] },
            },
          },
          select: {
            issue: {
              select: {
                id: true,
                status: true,
                priority: true,
                createdAt: true,
                updatedAt: true,
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    }),
    slaPolicyClient
      ? slaPolicyClient.findUnique({ where: { id: 'default' } }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const slaTargets = slaPolicyToTargetMap(slaPolicy);

  const payload: StaffWorkloadMember[] = staff.map((member) => {
    const uniqueIssues = new Map<
      string,
      { id: string; status: string; priority: string; createdAt: Date; updatedAt: Date }
    >();

    for (const issue of member.assignedIssues) {
      uniqueIssues.set(issue.id, issue);
    }
    for (const helper of member.helpingIssues) {
      uniqueIssues.set(helper.issue.id, helper.issue);
    }

    const activeList = Array.from(uniqueIssues.values());
    const activeCount = activeList.length;
    const overdueCount = activeList.filter((issue) => {
      const sla = getSlaInfo(
        {
          status: issue.status,
          priority: issue.priority,
          createdAt: issue.createdAt,
          updatedAt: issue.updatedAt,
        },
        slaTargets
      );
      return sla.state === 'overdue';
    }).length;

    return {
      id: member.id,
      name: member.name,
      email: member.email,
      isManager: Boolean(member.isManager),
      availability: (member.availability ?? 'AVAILABLE') as StaffAvailability,
      specialty: member.specialty,
      activeCount,
      overdueCount,
      loadLevel: getLoadLevel(activeCount),
    };
  });

  payload.sort((a, b) => {
    const availRankA = a.availability === 'AVAILABLE' ? 0 : a.availability === 'ON_SITE' ? 1 : 2;
    const availRankB = b.availability === 'AVAILABLE' ? 0 : b.availability === 'ON_SITE' ? 1 : 2;
    if (availRankA !== availRankB) return availRankA - availRankB;
    if (a.overdueCount !== b.overdueCount) return a.overdueCount - b.overdueCount;
    if (a.activeCount !== b.activeCount) return a.activeCount - b.activeCount;
    return a.name.localeCompare(b.name);
  });

  return NextResponse.json(payload);
}
