import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const [
    totalIssues,
    resolvedIssues,
    openIssuesCount,
    criticalIssues,
    departmentsCount,
    activeStaffCount,
    departments,
    deptAvgResolutionRaw,
    globalAvgRaw,
    ratingAgg,
    notificationsCount,
    recentIssues,
  ] = await Promise.all([
    prisma.issue.count(),
    prisma.issue.count({ where: { status: "RESOLVED" } }),
    prisma.issue.count({
      where: {
        status: {
          in: ["REPORTED", "ASSIGNED", "IN_PROGRESS", "VERIFICATION"],
        },
      },
    }),
    prisma.issue.count({
      where: { priority: { in: ["HIGH", "CRITICAL"] } },
    }),
    prisma.department.count({ where: { isOperational: true } }),
    prisma.user.count({ where: { role: { in: ["STAFF", "ADMIN"] } } }),
    prisma.department.findMany({
      where: { isOperational: true },
      include: {
        _count: {
          select: {
            issues: {
              where: {
                status: {
                  in: ["REPORTED", "ASSIGNED", "IN_PROGRESS", "VERIFICATION"],
                },
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.$queryRaw<Array<{ departmentId: string; avgResolutionMs: number }>>`
      SELECT
        "assignedDepartmentId" as "departmentId",
        AVG(EXTRACT(EPOCH FROM ("updatedAt" - "createdAt")) * 1000) as "avgResolutionMs"
      FROM "Issue"
      WHERE "status" = 'RESOLVED' AND "assignedDepartmentId" IS NOT NULL
      GROUP BY "assignedDepartmentId"
    `,
    prisma.$queryRaw<Array<{ avgResolutionMs: number }>>`
      SELECT AVG(EXTRACT(EPOCH FROM ("updatedAt" - "createdAt")) * 1000) as "avgResolutionMs"
      FROM "Issue"
      WHERE "status" = 'RESOLVED'
    `,
    prisma.issue.aggregate({
      where: { status: "RESOLVED", rating: { not: null } },
      _sum: { rating: true },
      _count: { rating: true },
    }),
    prisma.$queryRaw`
      SELECT AVG(EXTRACT(EPOCH FROM ("updatedAt" - "createdAt"))) as avg_seconds
      FROM "Issue"
      WHERE status = 'RESOLVED'
    `,
    prisma.notification
      .groupBy({
        by: ["message", "createdAt"],
        where: {
          issueId: null,
          NOT: {
            OR: [
              { message: { startsWith: "Your report" } },
              { message: { startsWith: "You have been assigned" } },
              { message: { startsWith: "New issue assigned" } },
            ],
          },
        },
      })
      .then((res) => res.length),
    prisma.issue.findMany({
      orderBy: { createdAt: "desc" },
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

  const deptAvgMap = new Map<string, number>();
  for (const row of deptAvgResolutionRaw) {
    deptAvgMap.set(row.departmentId, Number(row.avgResolutionMs));
  }

  const mappedDepartments = departments.map((dept) => {
    let icon = "🏢";
    const name = dept.name.toLowerCase();
    if (name.includes("water")) icon = "🚰";
    else if (name.includes("elect")) icon = "⚡";
    else if (name.includes("ict")) icon = "🌐";
    else if (name.includes("secur")) icon = "🔒";
    else if (name.includes("dorm")) icon = "🏨";
    else if (name.includes("class")) icon = "📚";
    else if (name.includes("cafe")) icon = "☕";
    else if (name.includes("env")) icon = "🌲";

    let avgResHours = "N/A";
    const avgMs = deptAvgMap.get(dept.id);
    if (avgMs !== undefined && avgMs !== null && !isNaN(avgMs)) {
      avgResHours = Math.round(avgMs / (1000 * 60 * 60)) + "h";
    }

    return {
      id: dept.id,
      name: dept.name,
      icon,
      openIssues: dept._count.issues,
      avgResolution: avgResHours,
    };
  });

  let globalAvgRes = "N/A";
  if (globalAvgRaw.length > 0 && globalAvgRaw[0].avgResolutionMs !== null) {
    const avgMs = Number(globalAvgRaw[0].avgResolutionMs);
    globalAvgRes = Math.round(avgMs / (1000 * 60 * 60)) + "h";
  }

  let studentSatisfaction = "N/A";
  if (ratingAgg._count.rating > 0) {
    const totalRating = ratingAgg._sum.rating || 0;
    const maxPossible = ratingAgg._count.rating * 5;
    studentSatisfaction = Math.round((totalRating / maxPossible) * 100) + "%";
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
