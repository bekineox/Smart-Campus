import { IssueStatus } from '@prisma/client';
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
    });

    const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });
    const now = new Date();

    const total = issues.length;
    const reported = issues.filter((issue) => issue.status === 'REPORTED').length;
    const assigned = issues.filter((issue) => issue.status === 'ASSIGNED').length;
    const inProgress = issues.filter((issue) => issue.status === 'IN_PROGRESS').length;
    const verification = issues.filter((issue) => issue.status === 'VERIFICATION').length;
    const resolved = issues.filter((issue) => issue.status === 'RESOLVED').length;
    const rejected = issues.filter((issue) => issue.status === 'REJECTED').length;
    const active = reported + assigned + inProgress + verification;
    const assignedOrBeyond = assigned + inProgress + verification + resolved;
    const critical = issues.filter((issue) => issue.priority === 'CRITICAL').length;
    const totalVotes = issues.reduce((sum, issue) => sum + (issue._count?.upvotes ?? 0), 0);
    const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;
    const assignmentRate = total ? Math.round((assignedOrBeyond / total) * 100) : 0;
    const escalationRate = total ? Math.round((critical / total) * 100) : 0;
    const engagementRate = total ? Math.min(100, Math.round((totalVotes / Math.max(total, 1)) * 25)) : 0;

    const trend = Array.from({ length: 8 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (7 - index), 1);
      const month = date.getMonth();
      const year = date.getFullYear();
      const opened = issues.filter((issue) => {
        const created = new Date(issue.createdAt);
        return created.getMonth() === month && created.getFullYear() === year;
      }).length;
      const resolvedForMonth = issues.filter((issue) => {
        const updated = new Date(issue.updatedAt);
        return issue.status === 'RESOLVED' && updated.getMonth() === month && updated.getFullYear() === year;
      }).length;

      return {
        label: monthFormatter.format(date),
        opened,
        resolved: resolvedForMonth,
        total: opened + resolvedForMonth,
      };
    });

    const departmentRows = Object.entries(
      issues.reduce((acc: Record<string, { total: number; active: number; resolved: number }>, issue) => {
        const key = issue.assignedDepartment?.name ?? 'Unassigned';
        acc[key] ??= { total: 0, active: 0, resolved: 0 };
        acc[key].total += 1;
        if (issue.status === 'RESOLVED') acc[key].resolved += 1;
        if (issue.status !== 'RESOLVED' && issue.status !== 'REJECTED') acc[key].active += 1;
        return acc;
      }, {} as Record<string, { total: number; active: number; resolved: number }>)
    )
      .sort((a: [string, any], b: [string, any]) => b[1].total - a[1].total)
      .slice(0, 5);

    const recentReports = [...issues]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    const activityLevelsRecord: Record<string, number> = {};
    issues.forEach((issue) => {
      const created = new Date(issue.createdAt);
      const key = `${created.getFullYear()}-${created.getMonth()}-${created.getDate()}`;
      activityLevelsRecord[key] = (activityLevelsRecord[key] ?? 0) + 1;
    });

    const issuesByImpactLevel = [...issues].sort((a, b) => {
      const levels = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
      const aVal = levels[a.impactLevel as keyof typeof levels] || 1;
      const bVal = levels[b.impactLevel as keyof typeof levels] || 1;
      return bVal - aVal;
    }).slice(0, 10);
    const issuesByAffectedCount = [...issues].sort((a, b) => (b.affectedStudentsCount ?? 0) - (a.affectedStudentsCount ?? 0)).slice(0, 10);

    const byStatus = {
      REPORTED: reported,
      ASSIGNED: assigned,
      IN_PROGRESS: inProgress,
      VERIFICATION: verification,
      RESOLVED: resolved,
      REJECTED: rejected,
    };
    const byCategory = { DORMITORY: 0, WATER: 0, ELECTRICITY: 0, CLASSROOM: 0, CAFETERIA: 0, ENVIRONMENT: 0, SECURITY: 0 };
    const byPriority = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
    
    issues.forEach((issue) => {
      if (byCategory[issue.category as keyof typeof byCategory] !== undefined)
        byCategory[issue.category as keyof typeof byCategory]++;
      if (byPriority[issue.priority as keyof typeof byPriority] !== undefined)
        byPriority[issue.priority as keyof typeof byPriority]++;
    });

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
    const OPEN_STATUSES: IssueStatus[] = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'];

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

    const openIssues = issues.filter((issue) => issue.status !== 'RESOLVED' && issue.status !== 'REJECTED').length;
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

    let scoreboard: Array<{
      id: string;
      name: string;
      resolvedCount: number;
      averageRating: number | null;
      ratingsCount: number;
    }> = [];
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
    // Fetch only the lightweight fields needed for ranking computation
    const minimalIssues = await prisma.issue.findMany({
      where: {
        status: { notIn: ['RESOLVED', 'REJECTED'] }
      },
      select: {
        id: true,
        impactLevel: true,
        affectedStudentsCount: true,
        supportVotesCount: true,
        updatedAt: true,
      }
    });

    if (minimalIssues.length === 0) return [];

    // Preserves exact JS CampusPulse ranking semantic:
    // score = impact * 1_000_000 + affected * 1_000 + votes * 10 + recency(in seconds)
    // with a deterministic tie-breaker on id DESC
    const levels = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };

    const sortedMinimal = minimalIssues.sort((a, b) => {
      const aImpact = levels[a.impactLevel as keyof typeof levels] || 1;
      const bImpact = levels[b.impactLevel as keyof typeof levels] || 1;

      const aScore = aImpact * 1000000 +
                     (a.affectedStudentsCount ?? 0) * 1000 +
                     (a.supportVotesCount ?? 0) * 10 +
                     (new Date(a.updatedAt).getTime() / 1000);

      const bScore = bImpact * 1000000 +
                     (b.affectedStudentsCount ?? 0) * 1000 +
                     (b.supportVotesCount ?? 0) * 10 +
                     (new Date(b.updatedAt).getTime() / 1000);

      if (bScore !== aScore) {
        return bScore - aScore;
      }

      if (b.id > a.id) return 1;
      if (b.id < a.id) return -1;
      return 0;
    });

    const top5Ids = sortedMinimal.slice(0, 5).map(i => i.id);

    // Fetch the full records only for the top 5
    const top5Issues = await prisma.issue.findMany({
      where: { id: { in: top5Ids } },
      include: {
        assignedDepartment: { select: { name: true } },
        _count: { select: { upvotes: true } }
      }
    });

    // Re-map back to sorted order
    const issuesMap = new Map(top5Issues.map(issue => [issue.id, issue]));
    return top5Ids.map(id => issuesMap.get(id)!).filter(Boolean);
  }
}
