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
    const issues = await prisma.issue.findMany({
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
    });

    const now = new Date();
    const monthFormatter = new Intl.DateTimeFormat('en-US', {
      month: 'short',
    });

    const total = issues.length;

    const reported = issues.filter(
      (issue) => issue.status === 'REPORTED',
    ).length;

    const assigned = issues.filter(
      (issue) => issue.status === 'ASSIGNED',
    ).length;

    const inProgress = issues.filter(
      (issue) => issue.status === 'IN_PROGRESS',
    ).length;

    const verification = issues.filter(
      (issue) => issue.status === 'VERIFICATION',
    ).length;

    const resolved = issues.filter(
      (issue) => issue.status === 'RESOLVED',
    ).length;

    const rejected = issues.filter(
      (issue) => issue.status === 'REJECTED',
    ).length;

    const active = reported + assigned + inProgress + verification;

    const assignedOrBeyond =
      assigned + inProgress + verification + resolved;

    const critical = issues.filter(
      (issue) => issue.priority === 'CRITICAL',
    ).length;

    const totalVotes = issues.reduce(
      (sum, issue) => sum + issue._count.upvotes,
      0,
    );

    const resolutionRate = total
      ? Math.round((resolved / total) * 100)
      : 0;

    const assignmentRate = total
      ? Math.round((assignedOrBeyond / total) * 100)
      : 0;

    const escalationRate = total
      ? Math.round((critical / total) * 100)
      : 0;

    const engagementRate = total
      ? Math.min(
          100,
          Math.round((totalVotes / total) * 25),
        )
      : 0;

    const trend = Array.from({ length: 8 }, (_, index) => {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - (7 - index),
        1,
      );

      const month = date.getMonth();
      const year = date.getFullYear();

      let opened = 0;
      let resolvedForMonth = 0;

      for (const issue of issues) {
        const createdAt = new Date(issue.createdAt);

        if (
          createdAt.getMonth() === month &&
          createdAt.getFullYear() === year
        ) {
          opened++;
        }

        if (issue.status === 'RESOLVED') {
          const updatedAt = new Date(issue.updatedAt);

          if (
            updatedAt.getMonth() === month &&
            updatedAt.getFullYear() === year
          ) {
            resolvedForMonth++;
          }
        }
      }

      return {
        label: monthFormatter.format(date),
        opened,
        resolved: resolvedForMonth,
        total: opened + resolvedForMonth,
      };
    });

    const departmentTotals = new Map<
      string,
      {
        total: number;
        active: number;
        resolved: number;
      }
    >();

    for (const issue of issues) {
      const departmentName =
        issue.assignedDepartment?.name ?? 'Unassigned';

      const current = departmentTotals.get(departmentName) ?? {
        total: 0,
        active: 0,
        resolved: 0,
      };

      current.total++;

      if (issue.status === 'RESOLVED') {
        current.resolved++;
      }

      if (
        issue.status !== 'RESOLVED' &&
        issue.status !== 'REJECTED'
      ) {
        current.active++;
      }

      departmentTotals.set(departmentName, current);
    }

    const departmentRows = Array.from(
      departmentTotals.entries(),
    )
      .sort(([, a], [, b]) => b.total - a.total)
      .slice(0, 5);

    const recentReports = [...issues]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime(),
      )
      .slice(0, 5);

    const activityLevels: Record<string, number> = {};

    for (const issue of issues) {
      const createdAt = new Date(issue.createdAt);

      const key = [
        createdAt.getFullYear(),
        createdAt.getMonth(),
        createdAt.getDate(),
      ].join('-');

      activityLevels[key] =
        (activityLevels[key] ?? 0) + 1;
    }

    const impactLevels = {
      LOW: 1,
      MEDIUM: 2,
      HIGH: 3,
      CRITICAL: 4,
    } as const;

    const issuesByImpactLevel = [...issues]
      .sort((a, b) => {
        const aValue =
          impactLevels[
            a.impactLevel as keyof typeof impactLevels
          ] ?? 1;

        const bValue =
          impactLevels[
            b.impactLevel as keyof typeof impactLevels
          ] ?? 1;

        return bValue - aValue;
      })
      .slice(0, 10);

    const issuesByAffectedCount = [...issues]
      .sort(
        (a, b) =>
          (b.affectedStudentsCount ?? 0) -
          (a.affectedStudentsCount ?? 0),
      )
      .slice(0, 10);

    const byStatus = {
      REPORTED: reported,
      ASSIGNED: assigned,
      IN_PROGRESS: inProgress,
      VERIFICATION: verification,
      RESOLVED: resolved,
      REJECTED: rejected,
    };

    const byCategory = {
      DORMITORY: 0,
      WATER: 0,
      ELECTRICITY: 0,
      CLASSROOM: 0,
      CAFETERIA: 0,
      ENVIRONMENT: 0,
      SECURITY: 0,
    };

    const byPriority = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      CRITICAL: 0,
    };

    for (const issue of issues) {
      if (
        issue.category in byCategory
      ) {
        byCategory[
          issue.category as keyof typeof byCategory
        ]++;
      }

      if (
        issue.priority in byPriority
      ) {
        byPriority[
          issue.priority as keyof typeof byPriority
        ]++;
      }
    }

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
      openIssues,
      resolvedIssues,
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

      prisma.issue.count({
        where: {
          status: {
            in: OPEN_STATUSES,
          },
        },
      }),

      prisma.issue.count({
        where: {
          status: 'RESOLVED',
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
      (issue) =>
        issue.status !== 'RESOLVED' &&
        issue.status !== 'REJECTED',
    ).length;

    const resolvedIssuesList = issues.filter(
      (issue) => issue.status === 'RESOLVED',
    );

    const resolvedIssues =
      resolvedIssuesList.length;

    let averageResolutionTimeMs = 0;

    if (resolvedIssues > 0) {
      const totalResolutionTimeMs =
        resolvedIssuesList.reduce(
          (sum, issue) => {
            const duration =
              new Date(issue.updatedAt).getTime() -
              new Date(issue.createdAt).getTime();

            return sum + Math.max(0, duration);
          },
          0,
        );

      averageResolutionTimeMs =
        totalResolutionTimeMs / resolvedIssues;
    }

    const issuesWithRating =
      resolvedIssuesList.filter(
        (issue) =>
          issue.rating !== null &&
          issue.rating !== undefined,
      );

    let studentSatisfaction = 0;
    let averageRating = 0;

    if (issuesWithRating.length > 0) {
      const totalRating =
        issuesWithRating.reduce(
          (sum, issue) =>
            sum + (issue.rating ?? 0),
          0,
        );

      averageRating =
        totalRating / issuesWithRating.length;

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
      ratingsCount:
        issuesWithRating.length,
      scoreboard,
    };
  }

  // ---------------------------------------------------------------------------
  // Trending
  // ---------------------------------------------------------------------------

  private static async getTrendingIssues() {
    /**
     * Only fetch the fields required for ranking.
     *
     * Ranking:
     *
     * impact       * 1,000,000
     * affected     * 1,000
     * supportVotes * 10
     * recency      * 1
     *
     * ID is used as the deterministic tie-breaker.
     */
    const minimalIssues =
      await prisma.issue.findMany({
        where: {
          status: {
            notIn: [
              'RESOLVED',
              'REJECTED',
            ],
          },
        },

        select: {
          id: true,
          impactLevel: true,
          affectedStudentsCount: true,
          supportVotesCount: true,
          updatedAt: true,
        },
      });

    if (minimalIssues.length === 0) {
      return [];
    }

    const levels = {
      LOW: 1,
      MEDIUM: 2,
      HIGH: 3,
      CRITICAL: 4,
    } as const;

    const sortedMinimal =
      minimalIssues.sort((a, b) => {
        const aImpact =
          levels[
            a.impactLevel as keyof typeof levels
          ] ?? 1;

        const bImpact =
          levels[
            b.impactLevel as keyof typeof levels
          ] ?? 1;

        const aScore =
          aImpact * 1_000_000 +
          (a.affectedStudentsCount ?? 0) *
            1_000 +
          (a.supportVotesCount ?? 0) * 10 +
          new Date(
            a.updatedAt,
          ).getTime() /
            1000;

        const bScore =
          bImpact * 1_000_000 +
          (b.affectedStudentsCount ?? 0) *
            1_000 +
          (b.supportVotesCount ?? 0) * 10 +
          new Date(
            b.updatedAt,
          ).getTime() /
            1000;

        if (bScore !== aScore) {
          return bScore - aScore;
        }

        if (b.id > a.id) {
          return 1;
        }

        if (b.id < a.id) {
          return -1;
        }

        return 0;
      });

    const top5Ids =
      sortedMinimal
        .slice(0, 5)
        .map((issue) => issue.id);

    if (top5Ids.length === 0) {
      return [];
    }

    /**
     * Fetch complete records only for the top 5.
     */
    const top5Issues =
      await prisma.issue.findMany({
        where: {
          id: {
            in: top5Ids,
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
      });

    /**
     * Prisma's IN query does not guarantee ordering,
     * so restore the ranking order explicitly.
     */
    const issuesMap = new Map(
      top5Issues.map((issue) => [
        issue.id,
        issue,
      ]),
    );

    return top5Ids
      .map((id) => issuesMap.get(id))
      .filter(
        (
          issue,
        ): issue is NonNullable<
          typeof issue
        > => Boolean(issue),
      );
  }
}