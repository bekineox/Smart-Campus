import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const [
    totalIssues,
    resolvedIssues,
    openIssuesCount,
    criticalIssues,
    departmentsCount,
    activeStaffCount,
    departments,
    resolvedIssuesList,
    notificationsCount,
    recentIssues,
  ] = await Promise.all([
    prisma.issue.count(),
    prisma.issue.count({ where: { status: 'RESOLVED' } }),
    prisma.issue.count({
      where: {
        status: {
          in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'],
        },
      },
    }),
    prisma.issue.count({
      where: { priority: { in: ['HIGH', 'CRITICAL'] } },
    }),
    prisma.department.count({ where: { isOperational: true } }),
    prisma.user.count({ where: { role: { in: ['STAFF', 'ADMIN'] } } }),
    prisma.department.findMany({
      where: { isOperational: true },
      include: {
        _count: {
          select: {
            issues: {
              where: {
                status: {
                  in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'],
                },
              },
            },
          },
        },
        issues: {
          where: { status: 'RESOLVED' },
          select: { createdAt: true, updatedAt: true },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.issue.findMany({
      where: { status: 'RESOLVED' },
      select: { createdAt: true, updatedAt: true, rating: true },
    }),
    prisma.notification
      .groupBy({
        by: ['message', 'createdAt'],
        where: {
          issueId: null,
          NOT: {
            OR: [
              { message: { startsWith: 'Your report' } },
              { message: { startsWith: 'You have been assigned' } },
              { message: { startsWith: 'New issue assigned' } },
            ],
          },
        },
      })
      .then((res) => res.length),
    prisma.issue.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        createdAt: true,
        category: true,
        status: true,
      },
    }),
  ]);

  const mappedDepartments = departments.map((dept) => {
    let icon = '🏢';
    const name = dept.name.toLowerCase();
    if (name.includes('water')) icon = '🚰';
    else if (name.includes('elect')) icon = '⚡';
    else if (name.includes('ict')) icon = '🌐';
    else if (name.includes('secur')) icon = '🔒';
    else if (name.includes('dorm')) icon = '🏨';
    else if (name.includes('class')) icon = '📚';
    else if (name.includes('cafe')) icon = '☕';
    else if (name.includes('env')) icon = '🌲';

    let avgResHours = 'N/A';
    if (dept.issues.length > 0) {
      const totalMs = dept.issues.reduce(
        (acc, issue) =>
          acc + (issue.updatedAt.getTime() - issue.createdAt.getTime()),
        0,
      );
      const avgMs = totalMs / dept.issues.length;
      avgResHours = Math.round(avgMs / (1000 * 60 * 60)) + 'h';
    }

    return {
      id: dept.id,
      name: dept.name,
      icon,
      openIssues: dept._count.issues,
      avgResolution: avgResHours,
    };
  });

  let globalAvgRes = 'N/A';
  if (resolvedIssuesList.length > 0) {
    const totalMs = resolvedIssuesList.reduce(
      (acc, issue) =>
        acc + (issue.updatedAt.getTime() - issue.createdAt.getTime()),
      0,
    );
    const avgMs = totalMs / resolvedIssuesList.length;
    globalAvgRes = Math.round(avgMs / (1000 * 60 * 60)) + 'h';
  }

  let studentSatisfaction = 'N/A';
  const ratedIssues = resolvedIssuesList.filter((i) => i.rating !== null);
  if (ratedIssues.length > 0) {
    const totalRating = ratedIssues.reduce(
      (acc, issue) => acc + (issue.rating || 0),
      0,
    );
    const maxPossible = ratedIssues.length * 5;
    studentSatisfaction = Math.round((totalRating / maxPossible) * 100) + '%';
  }

  const recentActivity = recentIssues.map((issue) => ({
    text: `Issue ${issue.status}: ${issue.title}`,
    time: issue.createdAt,
    category: issue.category,
  }));

  return NextResponse.json({
    platformStats: {
      totalIssues,
      resolvedIssues,
      departments: departmentsCount,
      activeStaff: activeStaffCount,
      announcementsSent: notificationsCount,
    },
    health: {
      openIssues: openIssuesCount,
      criticalIssues,
      avgResolution: globalAvgRes,
      studentSatisfaction,
    },
    departmentOversight: mappedDepartments,
    recentActivity,
  });
}
