import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import type { Prisma } from '@prisma/client';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'STAFF') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const where: Prisma.IssueWhereInput = user.isManager
    ? { assignedDepartmentId: user.departmentId || undefined }
    : { assignedStaffId: user.id };

  const [assigned, inProgress, overdue, resolvedThisMonth] = await Promise.all([
    prisma.issue.count({
      where: {
        ...where,
        status: { not: 'REPORTED' },
      },
    }),
    prisma.issue.count({
      where: {
        ...where,
        status: 'IN_PROGRESS',
      },
    }),
    prisma.issue.count({
      where: {
        ...where,
        status: 'IN_PROGRESS',
        updatedAt: { lt: sevenDaysAgo },
      },
    }),
    prisma.issue.count({
      where: {
        ...where,
        status: 'RESOLVED',
        updatedAt: { gte: monthStart },
      },
    }),
  ]);

  return NextResponse.json({
    assigned,
    inProgress,
    overdue,
    resolvedThisMonth,
  });
}
