import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export class DashboardService {
  /**
   * Generates the Admin Dashboard Overview
   */
  static async getAdminOverview() {
    const issues = await prisma.issue.findMany({
      include: {
        assignedDepartment: { select: { name: true } },
        _count: { select: { upvotes: true } },
      },
      // ⚡ Bolt: Native DB sorting for recent reports avoids O(N log N) JS sorts
      orderBy: { createdAt: 'desc' },
    });

    const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });
    const now = new Date();

    const total = issues.length;

    // ⚡ Bolt: Single pass O(N) array iteration instead of 27 separate filter/reduce passes
    let reported = 0, assigned = 0, inProgress = 0, verification = 0, resolved = 0, rejected = 0;
    let critical = 0;
    let totalVotes = 0;
    const byCategory = { DORMITORY: 0, WATER: 0, ELECTRICITY: 0, CLASSROOM: 0, CAFETERIA: 0, ENVIRONMENT: 0, SECURITY: 0 };
    const byPriority = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
    const deptStats: Record<string, { total: number; active: number; resolved: number }> = {};
    const activityLevelsRecord: Record<string, number> = {};

    // Prepare trend tracking setup
    const trendMap = new Map<string, { opened: number; resolved: number }>();
    for (let index = 0; index < 8; index++) {
      const date = new Date(now.getFullYear(), now.getMonth() - (7 - index), 1);
      trendMap.set(`${date.getFullYear()}-${date.getMonth()}`, { opened: 0, resolved: 0 });
    }

    for (let i = 0; i < total; i++) {
      const issue = issues[i];
      const status = issue.status;

      // Status counts
      if (status === 'REPORTED') reported++;
      else if (status === 'ASSIGNED') assigned++;
      else if (status === 'IN_PROGRESS') inProgress++;
      else if (status === 'VERIFICATION') verification++;
      else if (status === 'RESOLVED') resolved++;
      else if (status === 'REJECTED') rejected++;

      // Priority counts
      if (issue.priority === 'CRITICAL') critical++;
      if (byPriority[issue.priority as keyof typeof byPriority] !== undefined) {
        byPriority[issue.priority as keyof typeof byPriority]++;
      }

      // Category counts
      if (byCategory[issue.category as keyof typeof byCategory] !== undefined) {
        byCategory[issue.category as keyof typeof byCategory]++;
      }

      // Votes
      totalVotes += (issue._count?.upvotes ?? 0);

      // Department stats
      const deptKey = issue.assignedDepartment?.name ?? 'Unassigned';
      if (!deptStats[deptKey]) deptStats[deptKey] = { total: 0, active: 0, resolved: 0 };
      deptStats[deptKey].total += 1;
      if (status === 'RESOLVED') deptStats[deptKey].resolved += 1;
      else if (status !== 'REJECTED') deptStats[deptKey].active += 1;

      // Activity levels & trends
      // Native Date objects avoid instantiating new Date(issue.createdAt)
      const createdDate = issue.createdAt;
      const createdKey = `${createdDate.getFullYear()}-${createdDate.getMonth()}-${createdDate.getDate()}`;
      activityLevelsRecord[createdKey] = (activityLevelsRecord[createdKey] ?? 0) + 1;

      const createdTrendKey = `${createdDate.getFullYear()}-${createdDate.getMonth()}`;
      const trendData = trendMap.get(createdTrendKey);
      if (trendData) trendData.opened++;

      if (status === 'RESOLVED') {
        const updatedDate = issue.updatedAt;
        const updatedTrendKey = `${updatedDate.getFullYear()}-${updatedDate.getMonth()}`;
        const updatedTrendData = trendMap.get(updatedTrendKey);
        if (updatedTrendData) updatedTrendData.resolved++;
      }
    }

    const active = reported + assigned + inProgress + verification;
    const assignedOrBeyond = assigned + inProgress + verification + resolved;
    const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;
    const assignmentRate = total ? Math.round((assignedOrBeyond / total) * 100) : 0;
    const escalationRate = total ? Math.round((critical / total) * 100) : 0;
    const engagementRate = total ? Math.min(100, Math.round((totalVotes / Math.max(total, 1)) * 25)) : 0;

    const trend = Array.from({ length: 8 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (7 - index), 1);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const stats = trendMap.get(key) || { opened: 0, resolved: 0 };
      return {
        label: monthFormatter.format(date),
        opened: stats.opened,
        resolved: stats.resolved,
        total: stats.opened + stats.resolved,
      };
    });

    const departmentRows = Object.entries(deptStats)
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 5);

    // Array is already sorted by createdAt desc from Prisma
    const recentReports = issues.slice(0, 5);

    // ⚡ Bolt: Compute sorts for impact and affected without copying array if possible
    // Note: slice() creates the copy we sort
    const issuesByImpactLevel = issues.slice().sort((a, b) => {
      const levels = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
      const aVal = levels[a.impactLevel as keyof typeof levels] || 1;
      const bVal = levels[b.impactLevel as keyof typeof levels] || 1;
      return bVal - aVal;
    }).slice(0, 10);

    const issuesByAffectedCount = issues.slice().sort((a, b) =>
      (b.affectedStudentsCount ?? 0) - (a.affectedStudentsCount ?? 0)
    ).slice(0, 10);

    const byStatus = {
      REPORTED: reported,
      ASSIGNED: assigned,
      IN_PROGRESS: inProgress,
      VERIFICATION: verification,
      RESOLVED: resolved,
      REJECTED: rejected,
    };

    const activeQueue = reported + assigned + inProgress + verification;

    return {
      dashboard: {
        total, reported, assigned, inProgress, verification, resolved, rejected,
        active, assignedOrBeyond, critical, totalVotes, resolutionRate, assignmentRate, escalationRate, engagementRate,
        trend, departmentRows, recentReports, activityLevels: activityLevelsRecord,
        issuesByImpactLevel, issuesByAffectedCount
      },
      analytics: {
        total,
        byStatus,
        byCategory,
        byPriority,
        resolutionRate,
        activeQueue,
      }
    };
  }

  /**
   * Generates the Department Dashboard Overview
   */
  static async getDepartmentOverview(user: { id: string; role: string; isManager?: boolean; departmentId?: string | null }) {
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
      throw new Error('Forbidden');
    }

    const where: Prisma.IssueWhereInput = {};
    if (user.isManager && user.departmentId) {
      where.assignedDepartmentId = user.departmentId;
    } else {
      where.assignedStaffId = user.id;
    }

    const [stats, analyticsData, activeIssues] = await Promise.all([
      this.getDepartmentStats(where),
      this.getDepartmentAnalytics(where, user.isManager ?? false, user.departmentId),
      prisma.issue.findMany({
        where: {
          ...where,
          status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
          affectedStudentsCount: { gt: 0 }
        },
        orderBy: { affectedStudentsCount: 'desc' },
        take: 5
      })
    ]);

    return {
      ...stats,
      analytics: analyticsData,
      activeIssues,
    };
  }

  /**
   * Generates the Student Dashboard Overview
   */
  static async getStudentOverview(studentId: string) {
    const OPEN_STATUSES = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'];

    const [myReports, openIssues, resolvedIssues, votesContributed, recentIssues, recentUpdates, trendingIssues] = await Promise.all([
      prisma.issue.count({ where: { authorId: studentId } }),
      prisma.issue.count({ where: { status: { in: OPEN_STATUSES } } }),
      prisma.issue.count({ where: { status: 'RESOLVED' } }),
      prisma.upvote.count({ where: { userId: studentId } }),
      prisma.issue.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { assignedDepartment: { select: { name: true } }, _count: { select: { upvotes: true } } }
      }),
      prisma.issue.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 4,
        include: { assignedDepartment: { select: { name: true } } }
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

  // --- Private Helpers: Department ---

  private static async getDepartmentStats(where: Prisma.IssueWhereInput) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [assigned, inProgress, overdue, resolvedThisMonth] = await Promise.all([
      prisma.issue.count({
        where: { ...where, status: { not: 'REPORTED' } },
      }),
      prisma.issue.count({
        where: { ...where, status: 'IN_PROGRESS' },
      }),
      prisma.issue.count({
        where: { ...where, status: { in: ['ASSIGNED', 'IN_PROGRESS'] }, updatedAt: { lt: sevenDaysAgo } },
      }),
      prisma.issue.count({
        where: { ...where, status: 'RESOLVED', updatedAt: { gte: startOfMonth, lt: startOfNextMonth } },
      }),
    ]);

    return { assigned, inProgress, overdue, resolvedThisMonth };
  }

  private static async getDepartmentAnalytics(where: Prisma.IssueWhereInput, isManager: boolean, departmentId?: string | null) {
    // Keep bounded fetch for analytics that require math
    const issues = await prisma.issue.findMany({
      where,
      select: { id: true, status: true, createdAt: true, updatedAt: true, rating: true },
    });

    const openIssues = issues.filter((issue) => !['RESOLVED', 'REJECTED'].includes(issue.status)).length;
    const resolvedIssuesList = issues.filter((issue) => issue.status === 'RESOLVED');
    const resolvedIssues = resolvedIssuesList.length;

    let averageResolutionTimeMs = 0;
    if (resolvedIssues > 0) {
      const totalMs = resolvedIssuesList.reduce((sum, issue) => {
        const duration = new Date(issue.updatedAt).getTime() - new Date(issue.createdAt).getTime();
        return sum + Math.max(0, duration);
      }, 0);
      averageResolutionTimeMs = totalMs / resolvedIssues;
    }

    const issuesWithRating = resolvedIssuesList.filter((issue) => issue.rating !== null && issue.rating !== undefined);
    let studentSatisfaction = 0;
    let averageRating = 0;
    if (issuesWithRating.length > 0) {
      const sumRating = issuesWithRating.reduce((sum, issue) => sum + (issue.rating ?? 0), 0);
      averageRating = sumRating / issuesWithRating.length;
      studentSatisfaction = Math.round((averageRating / 5) * 100);
    }

    let scoreboard: any[] = [];
    if (isManager && departmentId) {
      const staffMembers = await prisma.user.findMany({
        where: { role: 'STAFF', departmentId: departmentId },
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
        const ratedIssues = staff.assignedIssues.filter((issue) => issue.rating !== null && issue.rating !== undefined);
        let avgRating = 0;
        if (ratedIssues.length > 0) {
          const sumRating = ratedIssues.reduce((sum, issue) => sum + (issue.rating ?? 0), 0);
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
        if (b.resolvedCount !== a.resolvedCount) return b.resolvedCount - a.resolvedCount;
        return (b.averageRating ?? 0) - (a.averageRating ?? 0);
      });
    }

    return {
      openIssues,
      resolvedIssues,
      averageResolutionTimeMs,
      studentSatisfaction,
      averageRating,
      ratingsCount: issuesWithRating.length,
      scoreboard,
    };
  }

  // --- Private Helpers: Trending Algorithm ---

  private static async getTrendingIssues() {
    // Preserves exact JS CampusPulse ranking semantic:
    // score = impact * 1_000_000 + affected * 1_000 + votes * 10 + recency(in seconds)
    // with a deterministic tie-breaker on id DESC
    const rawTrending = await prisma.$queryRaw`
      SELECT id 
      FROM "Issue" 
      WHERE status NOT IN ('RESOLVED', 'REJECTED')
      ORDER BY (
        COALESCE(CASE "impactLevel"::text
          WHEN 'LOW' THEN 1 
          WHEN 'MEDIUM' THEN 2 
          WHEN 'HIGH' THEN 3 
          WHEN 'CRITICAL' THEN 4 
          ELSE 1 
        END, 1) * 1000000 +
        COALESCE("affectedStudentsCount", 0) * 1000 +
        COALESCE("supportVotesCount", 0) * 10 +
        EXTRACT(EPOCH FROM "updatedAt")
      ) DESC,
      id DESC
      LIMIT 5
    ` as { id: string }[];

    if (rawTrending.length === 0) return [];

    const ids = rawTrending.map(r => r.id);
    const issues = await prisma.issue.findMany({
      where: { id: { in: ids } },
      include: {
        assignedDepartment: { select: { name: true } },
        _count: { select: { upvotes: true } }
      }
    });

    // findMany doesn't preserve IN clause order, so we manually re-sort by the ordered IDs
    return ids.map(id => issues.find(i => i.id === id)!).filter(Boolean);
  }
}
