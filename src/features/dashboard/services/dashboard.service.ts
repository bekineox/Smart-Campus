import { IssueStatus, Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';

export class DashboardService {
  /**
   * Generates the Admin Dashboard Overview.
   *
   * Notes:
   * - Keeps the current dashboard response contract.
   * - Uses a single issue fetch for metrics that require in-memory calculations.
   * - Uses lightweight fields wherever possible.
   * - Keeps trending calculation in application code to avoid raw SQL/type
   *   reconstruction and then fetches complete records only for the top 5.
   */
  static async getAdminOverview() {
    const now = new Date();
    const monthFormatter = new Intl.DateTimeFormat('en-US', {
      month: 'short',
    });

    const listIncludes = {
      assignedDepartment: { select: { name: true } },
      _count: { select: { upvotes: true } }
    };

    const [
      total,
      totalVotes,
      statusGroups,
      priorityGroups,
      categoryGroups,
      departmentGroups,
      departments,
      dateData,
      recentReports,
      issuesByAffectedCount,
      issuesByImpactLevel
    ] = await Promise.all([
      prisma.issue.count(),
      prisma.upvote.count(),
      prisma.issue.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.issue.groupBy({ by: ['priority'], _count: { _all: true } }),
      prisma.issue.groupBy({ by: ['category'], _count: { _all: true } }),
      prisma.issue.groupBy({ by: ['assignedDepartmentId', 'status'], _count: { _all: true } }),
      prisma.department.findMany({ select: { id: true, name: true } }),
      prisma.issue.findMany({ select: { createdAt: true, updatedAt: true, status: true } }),
      prisma.issue.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: listIncludes }),
      prisma.issue.findMany({ orderBy: { affectedStudentsCount: 'desc' }, take: 10, include: listIncludes }),
      prisma.issue.findMany({ orderBy: { impactLevel: 'desc' }, take: 10, include: listIncludes }),
    ]);

    let reported = 0, assigned = 0, inProgress = 0, verification = 0, resolved = 0, rejected = 0;
    for (let i = 0; i < statusGroups.length; i++) {
      const g = statusGroups[i];
      if (g.status === 'REPORTED') reported = g._count._all;
      else if (g.status === 'ASSIGNED') assigned = g._count._all;
      else if (g.status === 'IN_PROGRESS') inProgress = g._count._all;
      else if (g.status === 'VERIFICATION') verification = g._count._all;
      else if (g.status === 'RESOLVED') resolved = g._count._all;
      else if (g.status === 'REJECTED') rejected = g._count._all;
    }

    let critical = 0, low = 0, medium = 0, high = 0;
    for (let i = 0; i < priorityGroups.length; i++) {
      const g = priorityGroups[i];
      if (g.priority === 'CRITICAL') critical = g._count._all;
      else if (g.priority === 'LOW') low = g._count._all;
      else if (g.priority === 'MEDIUM') medium = g._count._all;
      else if (g.priority === 'HIGH') high = g._count._all;
    }

    let dormitory = 0, water = 0, electricity = 0, classroom = 0, cafeteria = 0, environment = 0, security = 0;
    for (let i = 0; i < categoryGroups.length; i++) {
      const g = categoryGroups[i];
      if (g.category === 'DORMITORY') dormitory = g._count._all;
      else if (g.category === 'WATER') water = g._count._all;
      else if (g.category === 'ELECTRICITY') electricity = g._count._all;
      else if (g.category === 'CLASSROOM') classroom = g._count._all;
      else if (g.category === 'CAFETERIA') cafeteria = g._count._all;
      else if (g.category === 'ENVIRONMENT') environment = g._count._all;
      else if (g.category === 'SECURITY') security = g._count._all;
    }

    const active = reported + assigned + inProgress + verification;
    const assignedOrBeyond = assigned + inProgress + verification + resolved;

    const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;
    const assignmentRate = total ? Math.round((assignedOrBeyond / total) * 100) : 0;
    const escalationRate = total ? Math.round((critical / total) * 100) : 0;
    const engagementRate = total ? Math.min(100, Math.round((totalVotes / total) * 25)) : 0;

    // ⚡ Bolt: Single O(n) pass over dateData using traditional for loop for performance
    const activityLevels: Record<string, number> = {};
    const trendMap = new Map<string, { opened: number; resolved: number }>();

    for (let i = 0, len = dateData.length; i < len; i++) {
      const item = dateData[i];
      const createdAt = item.createdAt; // Already Date object from Prisma
      const createdYear = createdAt.getFullYear();
      const createdMonth = createdAt.getMonth();

      const activityKey = `${createdYear}-${createdMonth}-${createdAt.getDate()}`;
      activityLevels[activityKey] = (activityLevels[activityKey] ?? 0) + 1;

      const trendKey = `${createdYear}-${createdMonth}`;
      const trendEntry = trendMap.get(trendKey) ?? { opened: 0, resolved: 0 };
      trendEntry.opened++;
      trendMap.set(trendKey, trendEntry);

      if (item.status === 'RESOLVED') {
        const updatedAt = item.updatedAt; // Already Date object from Prisma
        const resolvedKey = `${updatedAt.getFullYear()}-${updatedAt.getMonth()}`;
        const resolvedEntry = trendMap.get(resolvedKey) ?? { opened: 0, resolved: 0 };
        resolvedEntry.resolved++;
        trendMap.set(resolvedKey, resolvedEntry);
      }
    }

    const trend = Array.from({ length: 8 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (7 - index), 1);
      const month = date.getMonth();
      const year = date.getFullYear();

      const trendKey = `${year}-${month}`;
      const stats = trendMap.get(trendKey) ?? { opened: 0, resolved: 0 };

      return {
        label: monthFormatter.format(date),
        opened: stats.opened,
        resolved: stats.resolved,
        total: stats.opened + stats.resolved,
      };
    });

    const deptMap = new Map(departments.map(d => [d.id, d.name]));
    const departmentTotals = new Map<string, { total: number; active: number; resolved: number }>();

    for (const group of departmentGroups) {
      const name = group.assignedDepartmentId ? (deptMap.get(group.assignedDepartmentId) ?? 'Unassigned') : 'Unassigned';

      const current = departmentTotals.get(name) ?? { total: 0, active: 0, resolved: 0 };

      current.total += group._count._all;
      if (group.status === 'RESOLVED') {
        current.resolved += group._count._all;
      }
      if (group.status !== 'RESOLVED' && group.status !== 'REJECTED') {
        current.active += group._count._all;
      }

      departmentTotals.set(name, current);
    }

    const departmentRows = Array.from(departmentTotals.entries())
      .sort(([, a], [, b]) => b.total - a.total)
      .slice(0, 5);

    const byStatus = {
      REPORTED: reported,
      ASSIGNED: assigned,
      IN_PROGRESS: inProgress,
      VERIFICATION: verification,
      RESOLVED: resolved,
      REJECTED: rejected,
    };

    const byCategory = {
      DORMITORY: dormitory,
      WATER: water,
      ELECTRICITY: electricity,
      CLASSROOM: classroom,
      CAFETERIA: cafeteria,
      ENVIRONMENT: environment,
      SECURITY: security,
    };
    for (let i = 0, len = categoryGroups.length; i < len; i++) {
      const g = categoryGroups[i];
      if (g.category === 'DORMITORY') byCategory.DORMITORY = g._count._all;
      else if (g.category === 'WATER') byCategory.WATER = g._count._all;
      else if (g.category === 'ELECTRICITY') byCategory.ELECTRICITY = g._count._all;
      else if (g.category === 'CLASSROOM') byCategory.CLASSROOM = g._count._all;
      else if (g.category === 'CAFETERIA') byCategory.CAFETERIA = g._count._all;
      else if (g.category === 'ENVIRONMENT') byCategory.ENVIRONMENT = g._count._all;
      else if (g.category === 'SECURITY') byCategory.SECURITY = g._count._all;
    }

    const byPriority = {
      LOW: low,
      MEDIUM: medium,
      HIGH: high,
      CRITICAL: critical,
    };

    const activeQueue = active;

    return {
      dashboard: {
        total,
        reported,
        assigned,
        inProgress,
        verification,
        resolved,
        rejected,
        active,
        assignedOrBeyond,
        critical,
        totalVotes,
        resolutionRate,
        assignmentRate,
        escalationRate,
        engagementRate,
        trend,
        departmentRows,
        recentReports,
        activityLevels,
        issuesByImpactLevel,
        issuesByAffectedCount,
      },
      analytics: {
        total,
        byStatus,
        byCategory,
        byPriority,
        resolutionRate,
        activeQueue,
      },
    };
  }

  /**
   * Generates the Department Dashboard Overview.
   */
  static async getDepartmentOverview(user: {
    id: string;
    role: string;
    isManager?: boolean;
    departmentId?: string | null;
  }) {
    if (
      user.role !== 'STAFF' &&
      user.role !== 'ADMIN'
    ) {
      throw new Error('Forbidden');
    }

    const where: Prisma.IssueWhereInput = {};

    if (user.isManager && user.departmentId) {
      where.assignedDepartmentId = user.departmentId;
    } else {
      where.assignedStaffId = user.id;
    }

    const [
      stats,
      analyticsData,
      activeIssues,
    ] = await Promise.all([
      this.getDepartmentStats(where),

      this.getDepartmentAnalytics(
        where,
        user.isManager ?? false,
        user.departmentId,
      ),

      prisma.issue.findMany({
        where: {
          ...where,
          status: {
            in: ['ASSIGNED', 'IN_PROGRESS'],
          },
          affectedStudentsCount: {
            gt: 0,
          },
        },
        orderBy: {
          affectedStudentsCount: 'desc',
        },
        take: 5,
      }),
    ]);

    return {
      ...stats,
      analytics: analyticsData,
      activeIssues,
    };
  }

  /**
   * Generates the Student Dashboard Overview.
   */
  static async getStudentOverview(studentId: string) {
    const OPEN_STATUSES: IssueStatus[] = [
      'REPORTED',
      'ASSIGNED',
      'IN_PROGRESS',
      'VERIFICATION',
    ];

    const [
      myReports,
      statusGroups,
      votesContributed,
      recentIssues,
      recentUpdates,
      trendingIssues,
    ] = await Promise.all([
      prisma.issue.count({
        where: {
          authorId: studentId,
        },
      }),

      prisma.issue.groupBy({
        by: ['status'],
        _count: {
          _all: true,
        },
      }),

      prisma.upvote.count({
        where: {
          userId: studentId,
        },
      }),

      prisma.issue.findMany({
        orderBy: {
          createdAt: 'desc',
        },
        take: 5,
        include: {
          assignedDepartment: {
            select: {
              name: true,
            },
          },
          _count: {
            select: {
              upvotes: true,
            },
          },
        },
      }),

      prisma.issue.findMany({
        orderBy: {
          updatedAt: 'desc',
        },
        take: 4,
        include: {
          assignedDepartment: {
            select: {
              name: true,
            },
          },
        },
      }),

      this.getTrendingIssues(),
    ]);

    let openIssues = 0;
    let resolvedIssues = 0;

    for (let i = 0; i < statusGroups.length; i++) {
      const g = statusGroups[i];
      if (OPEN_STATUSES.includes(g.status)) {
        openIssues += g._count._all;
      } else if (g.status === 'RESOLVED') {
        resolvedIssues += g._count._all;
      }
    }

    return {
      stats: {
        myReports,
        openIssues,
        resolvedIssues,
        votesContributed,
      },

      recentIssues,
      recentUpdates,
      trendingIssues,
    };
  }

  // ---------------------------------------------------------------------------
  // Department helpers
  // ---------------------------------------------------------------------------

  private static async getDepartmentStats(
    where: Prisma.IssueWhereInput,
  ) {
    const now = new Date();

    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    );

    const startOfNextMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1,
    );

    const sevenDaysAgo = new Date(
      now.getTime() -
        7 * 24 * 60 * 60 * 1000,
    );

    const [
      assigned,
      inProgress,
      overdue,
      resolvedThisMonth,
    ] = await Promise.all([
      prisma.issue.count({
        where: {
          ...where,
          status: {
            not: 'REPORTED',
          },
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
          status: {
            in: ['ASSIGNED', 'IN_PROGRESS'],
          },
          updatedAt: {
            lt: sevenDaysAgo,
          },
        },
      }),

      prisma.issue.count({
        where: {
          ...where,
          status: 'RESOLVED',
          updatedAt: {
            gte: startOfMonth,
            lt: startOfNextMonth,
          },
        },
      }),
    ]);

    return {
      assigned,
      inProgress,
      overdue,
      resolvedThisMonth,
    };
  }

  private static async getDepartmentAnalytics(
    where: Prisma.IssueWhereInput,
    isManager: boolean,
    departmentId?: string | null,
  ) {
    const [openIssues, resolvedStats, resolvedDates] = await Promise.all([
      prisma.issue.count({
        where: {
          ...where,
          status: {
            notIn: ['RESOLVED', 'REJECTED'],
          },
        },
      }),
      prisma.issue.aggregate({
        where: {
          ...where,
          status: 'RESOLVED',
        },
        _count: {
          _all: true,
          rating: true,
        },
        _avg: {
          rating: true,
        },
      }),
      prisma.issue.findMany({
        where: {
          ...where,
          status: 'RESOLVED',
        },
        select: {
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    const resolvedIssues = resolvedStats._count._all;

    let averageResolutionTimeMs = 0;

    if (resolvedIssues > 0) {
      const totalResolutionTimeMs =
        // ⚡ Bolt: Prevent unnecessary `new Date()` allocations inside array reduction
        resolvedDates.reduce((sum, issue) => {
          const duration = issue.updatedAt
            ? issue.updatedAt.getTime() - issue.createdAt.getTime()
            : 0;

          return sum + Math.max(0, duration);
        }, 0);

      averageResolutionTimeMs =
        totalResolutionTimeMs / resolvedIssues;
    }

    let studentSatisfaction = 0;
    const averageRating = resolvedStats._avg.rating ?? 0;

    if (averageRating > 0) {
      studentSatisfaction = Math.round(
        (averageRating / 5) * 100,
      );
    }

    let scoreboard: Array<{
      id: string;
      name: string | null;
      resolvedCount: number;
      averageRating: number | null;
      ratingsCount: number;
    }> = [];

    if (isManager && departmentId) {
      const staffMembers =
        await prisma.user.findMany({
          where: {
            role: 'STAFF',
            departmentId,
          },
          select: {
            id: true,
            name: true,
            assignedIssues: {
              where: {
                status: 'RESOLVED',
              },
              select: {
                rating: true,
              },
            },
          },
        });

      scoreboard = staffMembers.map(
        (staff) => {
          const resolvedCount =
            staff.assignedIssues.length;

          const ratedIssues =
            staff.assignedIssues.filter(
              (issue) =>
                issue.rating !== null &&
                issue.rating !== undefined,
            );

          let avgRating = 0;

          if (ratedIssues.length > 0) {
            const totalRating =
              ratedIssues.reduce(
                (sum, issue) =>
                  sum + (issue.rating ?? 0),
                0,
              );

            avgRating = Number(
              (
                totalRating /
                ratedIssues.length
              ).toFixed(1),
            );
          }

          return {
            id: staff.id,
            name: staff.name,
            resolvedCount,
            averageRating:
              ratedIssues.length > 0
                ? avgRating
                : null,
            ratingsCount:
              ratedIssues.length,
          };
        },
      );

      scoreboard.sort((a, b) => {
        if (
          b.resolvedCount !==
          a.resolvedCount
        ) {
          return (
            b.resolvedCount -
            a.resolvedCount
          );
        }

        return (
          (b.averageRating ?? 0) -
          (a.averageRating ?? 0)
        );
      });
    }

    return {
      openIssues,
      resolvedIssues,
      averageResolutionTimeMs,
      studentSatisfaction,
      averageRating,
      ratingsCount: resolvedStats._count.rating || 0,
      scoreboard,
    };
  }

  // ---------------------------------------------------------------------------
  // Trending
  // ---------------------------------------------------------------------------

  private static async getTrendingIssues() {
    return prisma.issue.findMany({
      where: {
        status: {
          notIn: ['RESOLVED', 'REJECTED'],
        },
      },
      include: {
        assignedDepartment: {
          select: {
            name: true,
          },
        },
        _count: {
          select: {
            upvotes: true,
          },
        },
      },
      orderBy: [
        { impactLevel: 'desc' },
        { affectedStudentsCount: 'desc' },
        { supportVotesCount: 'desc' },
        { updatedAt: 'desc' },
        { id: 'desc' },
      ],
      take: 5,
    });
  }
}