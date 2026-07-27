import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import type { Prisma } from '@prisma/client';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const departmentId = user.departmentId;
  const isManager = user.isManager ?? false;

  const where: Prisma.IssueWhereInput = {};
  if (departmentId) {
    where.assignedDepartmentId = departmentId;
  } else {
    where.assignedStaffId = user.id;
  }

  const issues = await prisma.issue.findMany({
    where,
    select: {
      id: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      rating: true,
    },
  });

  const openIssues = issues.filter(
    (issue) => !['RESOLVED', 'REJECTED'].includes(issue.status)
  ).length;

  const resolvedIssuesList = issues.filter((issue) => issue.status === 'RESOLVED');
  const resolvedIssues = resolvedIssuesList.length;

  let averageResolutionTimeMs = 0;
  if (resolvedIssues > 0) {
    const totalMs = resolvedIssuesList.reduce((sum, issue) => {
      const duration =
        new Date(issue.updatedAt).getTime() - new Date(issue.createdAt).getTime();
      return sum + Math.max(0, duration);
    }, 0);
    averageResolutionTimeMs = totalMs / resolvedIssues;
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const overdueIssues = issues.filter(
    (issue) =>
      ['ASSIGNED', 'IN_PROGRESS'].includes(issue.status) &&
      new Date(issue.updatedAt) < sevenDaysAgo
  ).length;

  const issuesWithRating = resolvedIssuesList.filter(
    (issue) => issue.rating !== null && issue.rating !== undefined
  );
  let studentSatisfaction = 0;
  let averageRating = 0;
  if (issuesWithRating.length > 0) {
    const sumRating = issuesWithRating.reduce(
      (sum, issue) => sum + (issue.rating ?? 0),
      0
    );
    averageRating = sumRating / issuesWithRating.length;
    studentSatisfaction = Math.round((averageRating / 5) * 100);
  }

  let scoreboard: any[] | null = null;
  if (isManager && departmentId) {
    const staffMembers = await prisma.user.findMany({
      where: {
        role: 'STAFF',
        departmentId: departmentId,
      },
      select: {
        id: true,
        name: true,
        assignedIssues: {
          where: { status: 'RESOLVED' },
          select: { rating: true },
        },
      },
    });

    scoreboard = staffMembers.map((staff) => {
      const resolvedCount = staff.assignedIssues.length;
      const ratedIssues = staff.assignedIssues.filter(
        (issue) => issue.rating !== null && issue.rating !== undefined
      );
      let avgRating = 0;
      if (ratedIssues.length > 0) {
        const sumRating = ratedIssues.reduce(
          (sum, issue) => sum + (issue.rating ?? 0),
          0
        );
        avgRating = Number((sumRating / ratedIssues.length).toFixed(1));
      }

      return {
        id: staff.id,
        name: staff.name,
        resolvedCount,
        averageRating: ratedIssues.length > 0 ? avgRating : null,
        ratingsCount: ratedIssues.length,
      };
    });

    scoreboard.sort((a, b) => {
      if (b.resolvedCount !== a.resolvedCount) {
        return b.resolvedCount - a.resolvedCount;
      }
      return (b.averageRating ?? 0) - (a.averageRating ?? 0);
    });
  }

  return NextResponse.json({
    openIssues,
    resolvedIssues,
    averageResolutionTimeMs,
    overdueIssues,
    studentSatisfaction,
    averageRating,
    ratingsCount: issuesWithRating.length,
    scoreboard,
  });
}
