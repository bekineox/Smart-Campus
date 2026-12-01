import { prisma } from "@/lib/prisma";

export interface PlatformStatsResult {
  platformStats: {
    totalIssues: number;
    resolvedIssues: number;
    departments: number;
    activeStaff: number;
    announcementsSent: number;
  };
  health: {
    openIssues: number;
    criticalIssues: number;
    avgResolution: string;
    studentSatisfaction: string;
  };
  departmentOversight: Array<{
    id: string;
    name: string;
    icon: string;
    openIssues: number;
    avgResolution: string;
  }>;
  recentActivity: Array<{
    text: string;
    time: Date;
    category: string;
  }>;
}

const getDepartmentIcon = (name: string) => {
  if (name.includes("water")) return "🚰";
  if (name.includes("elect")) return "⚡";
  if (name.includes("ict")) return "🌐";
  if (name.includes("secur")) return "🔒";
  if (name.includes("dorm")) return "🏨";
  if (name.includes("class")) return "📚";
  if (name.includes("cafe")) return "☕";
  if (name.includes("env")) return "🌲";
  return "🏢";
};

export class AdminService {
  static async getPlatformStats() {
    const campusAdvisoryClient = (
      prisma as unknown as {
        campusAdvisory?: { count?: () => Promise<number> };
      }
    ).campusAdvisory;
    const auditLogClient = (
      prisma as unknown as {
        auditLog?: {
          findMany?: (args: {
            orderBy: { createdAt: 'desc' };
            take: number;
            select: { action: true; targetType: true; createdAt: true };
          }) => Promise<Array<{ action: string; targetType: string; createdAt: Date }>>;
        };
      }
    ).auditLog;

    const [
      totalIssues,
      resolvedIssues,
      openIssuesCount,
      criticalIssues,
      activeStaffCount,
      departments,
      deptAvgResolutionRaw,
      globalAvgRaw,
      ratingAgg,
      announcementsCount,
      recentAuditLogs,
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
      prisma.user.count({
        where: { role: { in: ["STAFF", "ADMIN"] }, isActive: true },
      }),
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
      typeof campusAdvisoryClient?.count === "function"
        ? campusAdvisoryClient.count()
        : Promise.resolve(0),
      typeof auditLogClient?.findMany === "function"
        ? auditLogClient.findMany({
            orderBy: { createdAt: "desc" },
            take: 5,
            select: { action: true, targetType: true, createdAt: true },
          })
        : Promise.resolve([]),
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

    const departmentsCount = departments.length;

    const deptAvgMap = new Map<string, number>();
    for (const row of deptAvgResolutionRaw) {
      deptAvgMap.set(row.departmentId, Number(row.avgResolutionMs));
    }

    const mappedDepartments = departments.map((dept) => {
      let avgResHours = "N/A";
      const avgMs = deptAvgMap.get(dept.id);
      if (avgMs !== undefined && avgMs !== null && !isNaN(avgMs)) {
        avgResHours = Math.round(avgMs / (1000 * 60 * 60)) + "h";
      }

      return {
        id: dept.id,
        name: dept.name,
        icon: getDepartmentIcon(dept.name.toLowerCase()),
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

    const recentActivity =
      recentAuditLogs.length > 0
        ? recentAuditLogs.map((log) => ({
            text: `${log.action} (${log.targetType})`,
            time: log.createdAt,
            category: log.targetType,
          }))
        : recentIssues.map((issue) => ({
            text: `Issue ${issue.status}: ${issue.title}`,
            time: issue.createdAt,
            category: issue.category,
          }));

    return {
      platformStats: {
        totalIssues,
        resolvedIssues,
        departments: departmentsCount,
        activeStaff: activeStaffCount,
        announcementsSent: announcementsCount,
      },
      health: {
        openIssues: openIssuesCount,
        criticalIssues,
        avgResolution: globalAvgRes,
        studentSatisfaction,
      },
      departmentOversight: mappedDepartments,
      recentActivity,
    };
  }
}
