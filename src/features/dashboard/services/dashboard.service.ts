import { IssueStatus, Prisma } from '@prisma/client';
import { CORE_CATEGORY_KEYS } from '@/features/issues/utils/categories';

import { prisma } from '@/lib/prisma';
import {
  buildStudentImpactStatsFromIssues,
  computeStudentImpactScore,
  evaluateStudentBadges,
  formatLeaderboardDisplayName,
  rankStudentContributors,
  type LeaderboardEntry,
} from '@/features/dashboard/utils/campus-impact';
import {
  buildDepartmentScorecardFromAggregates,
  getRangeStartDate,
  type AnalyticsRange,
  type DepartmentScorecardAggregateRow,
} from '@/features/dashboard/utils/department-scorecard';
import { buildSlaBreachedWhere } from '@/features/issues/utils/issue-query';
import {
  getSlaInfo,
  slaPolicyToTargetMap,
  type SlaTargetHoursMap,
} from '@/features/issues/utils/sla';
import { getLatestBlockersForIssues } from '@/features/issues/services/work-blocker.service';
import { isBlockerEligibleStatus } from '@/features/issues/utils/work-blocker';
import {
  computeFirstTimeFixMetrics,
  type DisputeAuditLogInput,
} from '@/features/departments/utils/first-time-fix';
import { CLAIMABLE_POOL_PRIORITIES } from '@/features/issues/utils/issue-permissions';

export class DashboardService {
  /**
   * Generates the Admin Dashboard Overview using database-level aggregations
   * (without loading full `Issue` history into Node memory).
   */
  static async getAdminOverview(range: AnalyticsRange = 'all') {
    const now = new Date();
    const monthFormatter = new Intl.DateTimeFormat('en-US', {
      month: 'short',
    });

    const listIncludes = {
      assignedDepartment: { select: { name: true } },
      _count: { select: { upvotes: true } }
    };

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
    const slaPolicyRow = slaPolicyClient
      ? await slaPolicyClient.findUnique({ where: { id: 'default' } }).catch(() => null)
      : null;
    const slaTargets = slaPolicyToTargetMap(slaPolicyRow);
    const rangeStart = getRangeStartDate(range, now);
    const eightMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 7, 1);
    const activitySince = new Date(now.getFullYear(), now.getMonth() - 12, now.getDate());
    const rangeClause = rangeStart
      ? Prisma.sql`WHERE "createdAt" >= ${rangeStart}`
      : Prisma.empty;
    const scorecardDateFilter = rangeStart ? { createdAt: { gte: rangeStart } } : undefined;

    const [
      total,
      totalVotes,
      statusGroups,
      priorityGroups,
      categoryGroups,
      departmentGroups,
      departments,
      overdue,
      avgResolutionRaw,
      activityDayRows,
      trendOpenedRows,
      trendResolvedRows,
      analyticsStatusGroups,
      analyticsCategoryGroups,
      analyticsPriorityGroups,
      departmentScorecardRows,
      recentReports,
      issuesByAffectedCount,
      issuesByImpactLevel,
      attentionIssues,
      recentActivity,
    ] = await Promise.all([
      prisma.issue.count(),
      prisma.upvote.count(),
      prisma.issue.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.issue.groupBy({ by: ['priority'], _count: { _all: true } }),
      prisma.issue.groupBy({ by: ['category'], _count: { _all: true } }),
      prisma.issue.groupBy({ by: ['assignedDepartmentId', 'status'], _count: { _all: true } }),
      prisma.department.findMany({ select: { id: true, name: true, isOperational: true } }),
      prisma.issue.count({ where: buildSlaBreachedWhere(slaTargets, now) }),
      prisma.$queryRaw<Array<{ avgMs: number | null }>>`
        SELECT AVG(GREATEST(0, EXTRACT(EPOCH FROM ("updatedAt" - "createdAt")) * 1000))::float AS "avgMs"
        FROM "Issue"
        WHERE "status" = 'RESOLVED'
      `,
      prisma.$queryRaw<Array<{ year: number; month: number; day: number; count: number }>>`
        SELECT
          EXTRACT(YEAR FROM "createdAt")::int AS "year",
          (EXTRACT(MONTH FROM "createdAt")::int - 1) AS "month",
          EXTRACT(DAY FROM "createdAt")::int AS "day",
          COUNT(*)::int AS "count"
        FROM "Issue"
        WHERE "createdAt" >= ${activitySince}
        GROUP BY 1, 2, 3
      `,
      prisma.$queryRaw<Array<{ year: number; month: number; count: number }>>`
        SELECT
          EXTRACT(YEAR FROM "createdAt")::int AS "year",
          (EXTRACT(MONTH FROM "createdAt")::int - 1) AS "month",
          COUNT(*)::int AS "count"
        FROM "Issue"
        WHERE "createdAt" >= ${eightMonthsAgo}
        GROUP BY 1, 2
      `,
      prisma.$queryRaw<Array<{ year: number; month: number; count: number }>>`
        SELECT
          EXTRACT(YEAR FROM "updatedAt")::int AS "year",
          (EXTRACT(MONTH FROM "updatedAt")::int - 1) AS "month",
          COUNT(*)::int AS "count"
        FROM "Issue"
        WHERE "status" = 'RESOLVED' AND "updatedAt" >= ${eightMonthsAgo}
        GROUP BY 1, 2
      `,
      scorecardDateFilter
        ? prisma.issue.groupBy({
            by: ['status'],
            where: scorecardDateFilter,
            _count: { _all: true },
          })
        : Promise.resolve(null),
      scorecardDateFilter
        ? prisma.issue.groupBy({
            by: ['category'],
            where: scorecardDateFilter,
            _count: { _all: true },
          })
        : Promise.resolve(null),
      scorecardDateFilter
        ? prisma.issue.groupBy({
            by: ['priority'],
            where: scorecardDateFilter,
            _count: { _all: true },
          })
        : Promise.resolve(null),
      prisma.$queryRaw<DepartmentScorecardAggregateRow[]>`
        SELECT
          "assignedDepartmentId",
          COUNT(*)::int AS "totalIssues",
          COUNT(*) FILTER (WHERE "status" NOT IN ('RESOLVED', 'REJECTED'))::int AS "activeIssues",
          COUNT(*) FILTER (WHERE "status" = 'RESOLVED')::int AS "resolvedIssues",
          COUNT(*) FILTER (WHERE "status" = 'REJECTED')::int AS "rejectedIssues",
          COUNT(*) FILTER (
            WHERE "status" NOT IN ('RESOLVED', 'REJECTED', 'VERIFICATION')
              AND EXTRACT(EPOCH FROM (${now} - "createdAt")) / 3600.0 > (
                CASE "priority"
                  WHEN 'CRITICAL' THEN ${slaTargets.CRITICAL}
                  WHEN 'HIGH' THEN ${slaTargets.HIGH}
                  WHEN 'MEDIUM' THEN ${slaTargets.MEDIUM}
                  ELSE ${slaTargets.LOW}
                END
              )
          )::int AS "currentlyOverdueCount",
          COUNT(*) FILTER (
            WHERE "status" = 'RESOLVED'
              AND GREATEST(0, EXTRACT(EPOCH FROM ("updatedAt" - "createdAt")) / 3600.0) <= (
                CASE "priority"
                  WHEN 'CRITICAL' THEN ${slaTargets.CRITICAL}
                  WHEN 'HIGH' THEN ${slaTargets.HIGH}
                  WHEN 'MEDIUM' THEN ${slaTargets.MEDIUM}
                  ELSE ${slaTargets.LOW}
                END
              )
          )::int AS "slaMetCount",
          (
            COUNT(*) FILTER (
              WHERE "status" = 'RESOLVED'
                AND GREATEST(0, EXTRACT(EPOCH FROM ("updatedAt" - "createdAt")) / 3600.0) > (
                  CASE "priority"
                    WHEN 'CRITICAL' THEN ${slaTargets.CRITICAL}
                    WHEN 'HIGH' THEN ${slaTargets.HIGH}
                    WHEN 'MEDIUM' THEN ${slaTargets.MEDIUM}
                    ELSE ${slaTargets.LOW}
                  END
                )
            )
            +
            COUNT(*) FILTER (
              WHERE "status" NOT IN ('RESOLVED', 'REJECTED', 'VERIFICATION')
                AND EXTRACT(EPOCH FROM (${now} - "createdAt")) / 3600.0 > (
                  CASE "priority"
                    WHEN 'CRITICAL' THEN ${slaTargets.CRITICAL}
                    WHEN 'HIGH' THEN ${slaTargets.HIGH}
                    WHEN 'MEDIUM' THEN ${slaTargets.MEDIUM}
                    ELSE ${slaTargets.LOW}
                  END
                )
            )
          )::int AS "slaBreachedCount",
          COALESCE(
            SUM(
              CASE
                WHEN "status" = 'RESOLVED'
                THEN GREATEST(0, EXTRACT(EPOCH FROM ("updatedAt" - "createdAt")) / 3600.0)
                ELSE 0
              END
            ),
            0
          )::float AS "resolutionHoursSum",
          COALESCE(SUM(CASE WHEN "rating" BETWEEN 1 AND 5 THEN "rating" ELSE 0 END), 0)::int AS "ratingSum",
          COUNT(*) FILTER (WHERE "rating" BETWEEN 1 AND 5)::int AS "ratedCount"
        FROM "Issue"
        ${rangeClause}
        GROUP BY "assignedDepartmentId"
      `,
      prisma.issue.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: listIncludes }),
      prisma.issue.findMany({ orderBy: { affectedStudentsCount: 'desc' }, take: 10, include: listIncludes }),
      prisma.issue.findMany({ orderBy: { impactLevel: 'desc' }, take: 10, include: listIncludes }),
      prisma.issue.findMany({
        where: {
          status: { notIn: ['RESOLVED', 'REJECTED'] },
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
        take: 5,
        include: listIncludes,
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          action: true,
          targetType: true,
          targetId: true,
          createdAt: true,
          actor: { select: { name: true, role: true } },
        },
      }),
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

    const byCategory: Record<string, number> = {};
    for (const key of CORE_CATEGORY_KEYS) {
      byCategory[key] = 0;
    }
    for (let i = 0; i < categoryGroups.length; i++) {
      const g = categoryGroups[i];
      byCategory[g.category] = (byCategory[g.category] ?? 0) + g._count._all;
    }

    const active = reported + assigned + inProgress + verification;
    const assignedOrBeyond = assigned + inProgress + verification + resolved;

    const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;
    const assignmentRate = total ? Math.round((assignedOrBeyond / total) * 100) : 0;
    const escalationRate = total ? Math.round((critical / total) * 100) : 0;
    const engagementRate = total ? Math.min(100, Math.round((totalVotes / total) * 25)) : 0;

    const activityLevels: Record<string, number> = {};
    for (const row of activityDayRows) {
      activityLevels[`${row.year}-${row.month}-${row.day}`] = Number(row.count) || 0;
    }

    const trendMap = new Map<string, { opened: number; resolved: number }>();
    for (const row of trendOpenedRows) {
      const key = `${row.year}-${row.month}`;
      const existing = trendMap.get(key) ?? { opened: 0, resolved: 0 };
      existing.opened = Number(row.count) || 0;
      trendMap.set(key, existing);
    }
    for (const row of trendResolvedRows) {
      const key = `${row.year}-${row.month}`;
      const existing = trendMap.get(key) ?? { opened: 0, resolved: 0 };
      existing.resolved = Number(row.count) || 0;
      trendMap.set(key, existing);
    }

    const averageResolutionTimeMs =
      avgResolutionRaw[0]?.avgMs !== null && avgResolutionRaw[0]?.avgMs !== undefined
        ? Number(avgResolutionRaw[0].avgMs)
        : 0;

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
    const departmentTotals = new Map<string, { id: string | null; name: string; total: number; active: number; resolved: number }>();
    let unassigned = 0;

    for (let i = 0, len = departmentGroups.length; i < len; i++) {
      const group = departmentGroups[i];
      const deptId = group.assignedDepartmentId;
      const name = deptId ? (deptMap.get(deptId) ?? 'Unassigned') : 'Unassigned';
      const mapKey = deptId ?? '__unassigned__';

      let current = departmentTotals.get(mapKey);
      if (!current) {
        current = { id: deptId, name, total: 0, active: 0, resolved: 0 };
        departmentTotals.set(mapKey, current);
      }

      const countAll = group._count._all;
      current.total += countAll;

      if (group.status === 'RESOLVED') {
        current.resolved += countAll;
      } else if (group.status !== 'REJECTED') {
        current.active += countAll;
        if (!deptId) {
          unassigned += countAll;
        }
      }
    }

    const departmentPerformance = Array.from(departmentTotals.values())
      .sort((a, b) => b.total - a.total)
      .map((item) => ({
        ...item,
        resolutionRate: item.total ? Math.round((item.resolved / item.total) * 100) : 0,
      }));

    const departmentRows = departmentPerformance.map<[string, { total: number; active: number; resolved: number }]>(
      (item) => [item.name, { total: item.total, active: item.active, resolved: item.resolved }]
    );

    const byStatus = {
      REPORTED: reported,
      ASSIGNED: assigned,
      IN_PROGRESS: inProgress,
      VERIFICATION: verification,
      RESOLVED: resolved,
      REJECTED: rejected,
    };

    const byPriority = {
      LOW: low,
      MEDIUM: medium,
      HIGH: high,
      CRITICAL: critical,
    };

    const activeQueue = active;

    const analyticsStatus = {
      REPORTED: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      VERIFICATION: 0,
      RESOLVED: 0,
      REJECTED: 0,
    };
    const analyticsCategory: Record<string, number> = {};
    for (const key of CORE_CATEGORY_KEYS) {
      analyticsCategory[key] = 0;
    }
    const analyticsPriority = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      CRITICAL: 0,
    };

    for (const g of analyticsStatusGroups ?? []) {
      if (g.status in analyticsStatus) {
        analyticsStatus[g.status as keyof typeof analyticsStatus] = g._count._all;
      }
    }
    for (const g of analyticsCategoryGroups ?? []) {
      analyticsCategory[g.category] = (analyticsCategory[g.category] ?? 0) + g._count._all;
    }
    for (const g of analyticsPriorityGroups ?? []) {
      if (g.priority in analyticsPriority) {
        analyticsPriority[g.priority as keyof typeof analyticsPriority] = g._count._all;
      }
    }

    const analyticsTotal =
      analyticsStatus.REPORTED +
      analyticsStatus.ASSIGNED +
      analyticsStatus.IN_PROGRESS +
      analyticsStatus.VERIFICATION +
      analyticsStatus.RESOLVED +
      analyticsStatus.REJECTED;
    const analyticsActiveQueue =
      analyticsStatus.REPORTED +
      analyticsStatus.ASSIGNED +
      analyticsStatus.IN_PROGRESS +
      analyticsStatus.VERIFICATION;
    const analyticsResolutionRate = analyticsTotal
      ? Math.round((analyticsStatus.RESOLVED / analyticsTotal) * 100)
      : 0;

    const departmentScorecard = buildDepartmentScorecardFromAggregates(
      departments,
      departmentScorecardRows
    );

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
        unassigned,
        overdue,
        assignedOrBeyond,
        critical,
        totalVotes,
        resolutionRate,
        assignmentRate,
        escalationRate,
        engagementRate,
        averageResolutionTimeMs,
        byCategory,
        byPriority,
        trend,
        departmentRows,
        departmentPerformance,
        recentReports,
        attentionIssues,
        recentActivity,
        activityLevels,
        issuesByImpactLevel,
        issuesByAffectedCount,
      },
      analytics:
        range === 'all'
          ? {
              total,
              byStatus,
              byCategory,
              byPriority,
              resolutionRate,
              activeQueue,
              range,
              departmentScorecard,
            }
          : {
              total: analyticsTotal,
              byStatus: analyticsStatus,
              byCategory: analyticsCategory,
              byPriority: analyticsPriority,
              resolutionRate: analyticsResolutionRate,
              activeQueue: analyticsActiveQueue,
              range,
              departmentScorecard,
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
    const analyticsScope: 'department' | 'personal' =
      user.isManager && user.departmentId ? 'department' : 'personal';

    if (analyticsScope === 'department' && user.departmentId) {
      where.assignedDepartmentId = user.departmentId;
    } else {
      where.OR = [
        { assignedStaffId: user.id },
        { helpers: { some: { userId: user.id } } },
      ];
    }

    const reportedWhere: Prisma.IssueWhereInput =
      analyticsScope === 'department' && user.departmentId
        ? { ...where, status: 'REPORTED' }
        : {
            status: 'REPORTED',
            OR: [
              { assignedStaffId: user.id },
              { helpers: { some: { userId: user.id } } },
              ...(user.departmentId
                ? [
                    {
                      assignedDepartmentId: user.departmentId,
                      assignedStaffId: null,
                      priority: { in: [...CLAIMABLE_POOL_PRIORITIES] },
                    },
                  ]
                : []),
            ],
          };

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
    const slaPolicyRow = slaPolicyClient
      ? await slaPolicyClient.findUnique({ where: { id: 'default' } }).catch(() => null)
      : null;
    const slaTargets = slaPolicyToTargetMap(slaPolicyRow);

    const [
      stats,
      analyticsData,
      allActiveIssues,
    ] = await Promise.all([
      this.getDepartmentStats(where, reportedWhere),

      this.getDepartmentAnalytics(
        where,
        user.isManager ?? false,
        user.departmentId,
        slaTargets,
      ),

      prisma.issue.findMany({
        where: {
          ...where,
          status: {
            in: ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'],
          },
        },
        include: {
          assignedDepartment: { select: { name: true } },
          assignedStaff: { select: { id: true, name: true } },
          helpers: { include: { user: { select: { id: true, name: true } } } },
          _count: { select: { upvotes: true } },
        },
        orderBy: [
          { priority: 'desc' },
          { createdAt: 'asc' },
        ],
        take: 80,
      }),
    ]);

    const blockerMap = await getLatestBlockersForIssues(
      allActiveIssues.map((issue) => issue.id)
    );
    const enrichedAllOpen = allActiveIssues.map((issue) => ({
      ...issue,
      blocker: isBlockerEligibleStatus(issue.status)
        ? blockerMap.get(issue.id) ?? null
        : null,
    }));

    const enrichedActiveIssues = enrichedAllOpen.filter(
      (issue) => issue.status !== 'REPORTED'
    );

    const dueSoonIssues = enrichedAllOpen
      .filter((issue) => issue.status !== 'VERIFICATION')
      .map((issue) => ({
        issue,
        sla: getSlaInfo(
          {
            status: issue.status,
            priority: issue.priority,
            createdAt: issue.createdAt,
            updatedAt: issue.updatedAt,
          },
          slaTargets
        ),
      }))
      .filter(({ sla }) => sla.state === 'due-soon')
      .sort((a, b) => a.sla.dueAt.getTime() - b.sla.dueAt.getTime())
      .map(({ issue }) => issue);

    return {
      ...stats,
      slaTargets,
      analytics: analyticsData,
      activeIssues: enrichedActiveIssues.slice(0, 8),
      routeIssues: enrichedActiveIssues.slice(0, 50),
      dueSoonIssues,
      dueSoonCount: dueSoonIssues.length,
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
      myStatusGroups,
      statusGroups,
      votesContributed,
      recentIssuesRaw,
      recentUpdates,
      trendingIssues,
      recentlyFixedRaw,
      myIssueImpactRaw,
      contributorIssueGroups,
      contributorUpvoteGroups,
    ] = await Promise.all([
      prisma.issue.count({
        where: {
          authorId: studentId,
        },
      }),

      prisma.issue.groupBy({
        by: ['status'],
        where: {
          authorId: studentId,
        },
        _count: {
          _all: true,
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
          upvotes: {
            where: {
              userId: studentId,
            },
            select: {
              id: true,
            },
          },
        },
      }),

      prisma.issue.findMany({
        orderBy: {
          updatedAt: 'desc',
        },
        take: 5,
        include: {
          assignedDepartment: {
            select: {
              name: true,
            },
          },
        },
      }),

      this.getTrendingIssues(),

      prisma.issue.findMany({
        where: { status: 'RESOLVED' },
        orderBy: [
          { afterImageUrl: { sort: 'desc', nulls: 'last' } },
          { updatedAt: 'desc' },
        ],
        take: 6,
        select: {
          id: true,
          title: true,
          category: true,
          location: true,
          createdAt: true,
          updatedAt: true,
          afterImageUrl: true,
          affectedStudentsCount: true,
          rating: true,
          resolutionFeedback: true,
          assignedDepartment: { select: { name: true } },
          author: { select: { name: true } },
          images: {
            take: 1,
            orderBy: { createdAt: 'asc' },
            select: { secure_url: true },
          },
        },
      }),

      prisma.issue.findMany({
        where: {
          authorId: studentId,
          status: { not: 'REJECTED' },
        },
        select: {
          id: true,
          title: true,
          status: true,
          category: true,
          location: true,
          afterImageUrl: true,
          updatedAt: true,
          affectedStudentsCount: true,
          rating: true,
          assignedDepartment: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          updatedAt: 'desc',
        },
      }),

      prisma.issue.groupBy({
        by: ['authorId', 'status'],
        where: {
          status: { not: 'REJECTED' },
          author: { role: 'STUDENT' },
        },
        _count: {
          _all: true,
          rating: true,
        },
        _sum: {
          affectedStudentsCount: true,
        },
        _max: {
          affectedStudentsCount: true,
        },
      }),

      prisma.upvote.groupBy({
        by: ['userId'],
        where: {
          user: { role: 'STUDENT' },
        },
        _count: {
          _all: true,
        },
      }),
    ]);

    let myOpenIssues = 0;
    let myResolvedIssues = 0;

    for (let i = 0; i < myStatusGroups.length; i++) {
      const g = myStatusGroups[i];
      if (OPEN_STATUSES.includes(g.status)) {
        myOpenIssues += g._count._all;
      } else if (g.status === 'RESOLVED') {
        myResolvedIssues += g._count._all;
      }
    }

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

    const recentIssues = recentIssuesRaw.map(({ upvotes, ...issue }) => ({
      ...issue,
      hasUpvoted: upvotes.length > 0,
    }));

    const recentlyFixed = recentlyFixedRaw.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      location: item.location,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      beforeImageUrl: item.images[0]?.secure_url ?? null,
      afterImageUrl: item.afterImageUrl ?? null,
      affectedStudentsCount: item.affectedStudentsCount,
      rating: item.rating ?? null,
      resolutionFeedback: item.resolutionFeedback ?? null,
      departmentName: item.assignedDepartment?.name ?? null,
      reporterDisplayName: formatLeaderboardDisplayName(item.author?.name),
    }));

    const awaitingVerification: Array<{
      id: string;
      title: string;
      category: string;
      location: string;
      afterImageUrl: string | null;
      updatedAt: string;
      departmentName: string | null;
    }> = [];

    for (const item of myIssueImpactRaw) {
      if (item.status === 'VERIFICATION' && awaitingVerification.length < 10) {
        awaitingVerification.push({
          id: item.id,
          title: item.title,
          category: item.category,
          location: item.location,
          afterImageUrl: item.afterImageUrl,
          updatedAt: item.updatedAt.toISOString(),
          departmentName: item.assignedDepartment?.name ?? null,
        });
      }
    }

    const myImpactStats = buildStudentImpactStatsFromIssues(
      myIssueImpactRaw,
      votesContributed
    );
    const myTotalAffectedHelped = myImpactStats.totalAffectedHelped;

    const myBadges = evaluateStudentBadges(myImpactStats);
    const myImpactScore = computeStudentImpactScore(myImpactStats);

    const rankedContributors = rankStudentContributors(
      contributorIssueGroups,
      contributorUpvoteGroups
    );

    const myRank = rankedContributors.find((c) => c.id === studentId)?.rank ?? null;

    const topFive = rankedContributors.slice(0, 5);
    const topUsers =
      topFive.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: topFive.map((c) => c.id) } },
            select: { id: true, name: true },
          })
        : [];
    const userNameById = new Map(topUsers.map((u) => [u.id, u.name]));

    const leaderboard: LeaderboardEntry[] = topFive.map((entry) => ({
      rank: entry.rank,
      id: entry.id,
      displayName: formatLeaderboardDisplayName(userNameById.get(entry.id)),
      isCurrentUser: entry.id === studentId,
      impactScore: entry.impactScore,
      reportsCount: entry.reportsCount,
      resolvedCount: entry.resolvedCount,
      studentsHelped: entry.studentsHelped,
      topBadgeTitle: entry.topBadgeTitle,
    }));

    return {
      stats: {
        myReports,
        myOpenIssues,
        myResolvedIssues,
        openIssues,
        resolvedIssues,
        campusOpenIssues: openIssues,
        campusResolvedIssues: resolvedIssues,
        votesContributed,
      },

      recentIssues,
      recentUpdates,
      trendingIssues,
      recentlyFixed,
      awaitingVerification,
      impactSummary: {
        impactScore: myImpactScore,
        rank: myRank,
        studentsHelped: myTotalAffectedHelped,
        badges: myBadges,
      },
      leaderboard,
    };
  }

  // ---------------------------------------------------------------------------
  // Department helpers
  // ---------------------------------------------------------------------------

  private static async getDepartmentStats(
    where: Prisma.IssueWhereInput,
    reportedWhere: Prisma.IssueWhereInput,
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
      statusGroups,
      criticalHigh,
      campusReported,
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

      prisma.issue.groupBy({
        by: ['status'],
        where,
        _count: {
          _all: true,
        },
      }),

      prisma.issue.count({
        where: {
          ...where,
          status: {
            notIn: ['RESOLVED', 'REJECTED'],
          },
          priority: {
            in: ['CRITICAL', 'HIGH'],
          },
        },
      }),

      prisma.issue.count({
        where: reportedWhere,
      }),
    ]);

    let awaitingAction = 0;
    let verification = 0;
    let resolvedTotal = 0;
    for (let i = 0; i < statusGroups.length; i++) {
      const g = statusGroups[i];
      if (g.status === 'ASSIGNED') awaitingAction = g._count._all;
      else if (g.status === 'VERIFICATION') verification = g._count._all;
      else if (g.status === 'RESOLVED') resolvedTotal = g._count._all;
    }

    return {
      assigned,
      awaitingAction,
      inProgress,
      verification,
      resolvedTotal,
      criticalHigh,
      campusReported,
      overdue,
      resolvedThisMonth,
    };
  }

  private static async getDepartmentAnalytics(
    where: Prisma.IssueWhereInput,
    isManager: boolean,
    departmentId?: string | null,
    slaTargets?: SlaTargetHoursMap | null,
  ) {
    const [openIssues, resolvedStats, scopedIssues] = await Promise.all([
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
        where,
        select: {
          id: true,
          title: true,
          location: true,
          status: true,
          priority: true,
          description: true,
          rating: true,
          assignedStaffId: true,
          assignedStaff: { select: { id: true, name: true } },
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    const resolvedDates = scopedIssues.filter((i) => i.status === 'RESOLVED');
    const resolvedIssues = resolvedStats._count._all;

    let averageResolutionTimeMs = 0;

    if (resolvedDates.length > 0) {
      const totalResolutionTimeMs =
        // ⚡ Bolt: Prevent unnecessary `new Date()` allocations inside array reduction
        resolvedDates.reduce((sum, issue) => {
          const duration = issue.updatedAt
            ? issue.updatedAt.getTime() - issue.createdAt.getTime()
            : 0;

          return sum + Math.max(0, duration);
        }, 0);

      averageResolutionTimeMs =
        totalResolutionTimeMs / resolvedDates.length;
    }

    let overdueIssues = 0;
    let dueSoonIssues = 0;
    for (const issue of scopedIssues) {
      if (
        issue.status === 'RESOLVED' ||
        issue.status === 'REJECTED' ||
        issue.status === 'VERIFICATION'
      ) {
        continue;
      }
      const sla = getSlaInfo(
        {
          status: issue.status,
          priority: issue.priority,
          createdAt: issue.createdAt,
          updatedAt: issue.updatedAt,
        },
        slaTargets
      );
      if (sla.state === 'overdue') overdueIssues += 1;
      else if (sla.state === 'due-soon') dueSoonIssues += 1;
    }

    const auditClient = (
      prisma as unknown as {
        auditLog?: {
          findMany: (args: unknown) => Promise<DisputeAuditLogInput[]>;
        };
      }
    ).auditLog;

    const issueIds = scopedIssues.map((i) => i.id);
    const disputeLogs: DisputeAuditLogInput[] =
      issueIds.length > 0 && auditClient?.findMany
        ? await auditClient
            .findMany({
              where: {
                targetType: 'Issue',
                action: 'student.issue.verification_disputed',
                targetId: { in: issueIds },
              },
              orderBy: { createdAt: 'desc' },
              select: { targetId: true, createdAt: true, metadata: true },
            })
            .catch(() => [])
        : [];

    const firstTimeFix = computeFirstTimeFixMetrics(scopedIssues, disputeLogs);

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
      firstTimeFixRate: number | null;
      disputedCount: number;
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
              select: {
                id: true,
                title: true,
                location: true,
                status: true,
                description: true,
                rating: true,
                updatedAt: true,
              },
            },
          },
        });

      scoreboard = staffMembers.map(
        (staff) => {
          const resolvedAssigned = staff.assignedIssues.filter(
            (issue) => issue.status === 'RESOLVED'
          );
          const resolvedCount = resolvedAssigned.length;

          const ratedIssues =
            resolvedAssigned.filter(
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

          const techIssueIds = new Set(staff.assignedIssues.map((i) => i.id));
          const techDisputes = disputeLogs.filter(
            (log) => log.targetId && techIssueIds.has(log.targetId)
          );
          const techFtf = computeFirstTimeFixMetrics(
            staff.assignedIssues,
            techDisputes
          );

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
            firstTimeFixRate: techFtf.firstTimeFixRate,
            disputedCount: techFtf.disputedIssuesCount,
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

    const analyticsScope: 'department' | 'personal' =
      isManager && departmentId ? 'department' : 'personal';

    return {
      scope: analyticsScope,
      openIssues,
      resolvedIssues,
      overdueIssues,
      dueSoonIssues,
      averageResolutionTimeMs,
      studentSatisfaction,
      averageRating,
      ratingsCount: resolvedStats._count.rating || 0,
      firstTimeFix,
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