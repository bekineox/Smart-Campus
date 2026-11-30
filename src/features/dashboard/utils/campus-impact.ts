export type BadgeId =
  | 'first-spotter'
  | 'campus-hero'
  | 'trusted-verifier'
  | 'voice-multiplier'
  | 'fix-it-champion';

export interface StudentImpactStats {
  reportsCount: number;
  resolvedCount: number;
  totalAffectedHelped: number;
  maxAffectedOnSingleReport: number;
  votesGiven: number;
  verifiedWithFeedbackCount: number;
}

export const CAMPUS_IMPACT_WEIGHTS = {
  reportSubmitted: 10,
  reportResolved: 20,
  studentHelped: 2,
  voteGiven: 3,
  verifiedWithFeedback: 15,
} as const;

export const CAMPUS_IMPACT_SCORE_RULES: ReadonlyArray<{
  label: string;
  points: number;
  unitLabel: string;
  tone: 'primary' | 'emerald';
}> = [
  {
    label: 'Report submitted',
    points: CAMPUS_IMPACT_WEIGHTS.reportSubmitted,
    unitLabel: `+${CAMPUS_IMPACT_WEIGHTS.reportSubmitted} pts`,
    tone: 'primary',
  },
  {
    label: 'Report resolved',
    points: CAMPUS_IMPACT_WEIGHTS.reportResolved,
    unitLabel: `+${CAMPUS_IMPACT_WEIGHTS.reportResolved} pts`,
    tone: 'emerald',
  },
  {
    label: 'Fix verified with rating',
    points: CAMPUS_IMPACT_WEIGHTS.verifiedWithFeedback,
    unitLabel: `+${CAMPUS_IMPACT_WEIGHTS.verifiedWithFeedback} pts`,
    tone: 'emerald',
  },
  {
    label: 'Support vote given',
    points: CAMPUS_IMPACT_WEIGHTS.voteGiven,
    unitLabel: `+${CAMPUS_IMPACT_WEIGHTS.voteGiven} pts`,
    tone: 'primary',
  },
  {
    label: 'Affected student helped',
    points: CAMPUS_IMPACT_WEIGHTS.studentHelped,
    unitLabel: `+${CAMPUS_IMPACT_WEIGHTS.studentHelped} pts`,
    tone: 'primary',
  },
];

export type ImpactIssueRecord = {
  status: string;
  affectedStudentsCount?: number | null;
  rating?: number | null;
};

/**
 * Builds canonical `StudentImpactStats` from a student's non-rejected issues and votes cast.
 */
export function buildStudentImpactStatsFromIssues(
  issues: ReadonlyArray<ImpactIssueRecord>,
  votesGiven = 0
): StudentImpactStats {
  let reportsCount = 0;
  let resolvedCount = 0;
  let totalAffectedHelped = 0;
  let maxAffectedOnSingleReport = 0;
  let verifiedWithFeedbackCount = 0;

  for (const issue of issues) {
    if (issue.status === 'REJECTED') continue;
    reportsCount += 1;
    const affected = Math.max(0, issue.affectedStudentsCount ?? 0);
    totalAffectedHelped += affected;
    if (affected > maxAffectedOnSingleReport) {
      maxAffectedOnSingleReport = affected;
    }
    if (issue.status === 'RESOLVED') {
      resolvedCount += 1;
      if (issue.rating !== null && issue.rating !== undefined) {
        verifiedWithFeedbackCount += 1;
      }
    }
  }

  return {
    reportsCount,
    resolvedCount,
    totalAffectedHelped,
    maxAffectedOnSingleReport,
    votesGiven: Math.max(0, votesGiven),
    verifiedWithFeedbackCount,
  };
}

export interface StudentBadge {
  id: BadgeId;
  title: string;
  description: string;
  earned: boolean;
  progressLabel: string;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  displayName: string;
  isCurrentUser: boolean;
  impactScore: number;
  reportsCount: number;
  resolvedCount: number;
  studentsHelped: number;
  topBadgeTitle: string | null;
}

export function formatLeaderboardDisplayName(fullName?: string | null): string {
  const cleaned = (fullName ?? '').trim();
  if (!cleaned) return 'Campus Student';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}

export function computeStudentImpactScore(stats: StudentImpactStats): number {
  return (
    stats.reportsCount * CAMPUS_IMPACT_WEIGHTS.reportSubmitted +
    stats.resolvedCount * CAMPUS_IMPACT_WEIGHTS.reportResolved +
    stats.totalAffectedHelped * CAMPUS_IMPACT_WEIGHTS.studentHelped +
    stats.votesGiven * CAMPUS_IMPACT_WEIGHTS.voteGiven +
    stats.verifiedWithFeedbackCount * CAMPUS_IMPACT_WEIGHTS.verifiedWithFeedback
  );
}

export function evaluateStudentBadges(stats: StudentImpactStats): StudentBadge[] {
  const heroProgress = Math.min(stats.maxAffectedOnSingleReport, 20);
  const verifierEarned = stats.verifiedWithFeedbackCount >= 1 || stats.resolvedCount >= 2;
  const championProgress = Math.min(stats.resolvedCount, 3);
  const voiceProgress = Math.min(stats.votesGiven, 5);

  return [
    {
      id: 'first-spotter',
      title: 'First Spotter',
      description: 'Submitted your first campus maintenance report.',
      earned: stats.reportsCount >= 1,
      progressLabel: stats.reportsCount >= 1 ? 'Unlocked' : '0/1 reports',
    },
    {
      id: 'campus-hero',
      title: 'Campus Hero',
      description: 'Filed a report helping 20+ affected students.',
      earned: stats.maxAffectedOnSingleReport >= 20,
      progressLabel:
        stats.maxAffectedOnSingleReport >= 20
          ? `${stats.maxAffectedOnSingleReport} helped`
          : `${heroProgress}/20 students on 1 report`,
    },
    {
      id: 'trusted-verifier',
      title: 'Trusted Verifier',
      description: 'Verified resolved campus repairs with student feedback.',
      earned: verifierEarned,
      progressLabel: verifierEarned ? 'Unlocked' : '0/1 verified fixes',
    },
    {
      id: 'voice-multiplier',
      title: 'Voice Multiplier',
      description: 'Endorsed 5+ campus issues to raise visibility.',
      earned: stats.votesGiven >= 5,
      progressLabel: stats.votesGiven >= 5 ? 'Unlocked' : `${voiceProgress}/5 votes`,
    },
    {
      id: 'fix-it-champion',
      title: 'Fix-It Champion',
      description: 'Had 3+ reported issues resolved for the campus.',
      earned: stats.resolvedCount >= 3,
      progressLabel:
        stats.resolvedCount >= 3 ? 'Unlocked' : `${championProgress}/3 resolved`,
    },
  ];
}

export function getHighestEarnedBadgeTitle(stats: StudentImpactStats): string | null {
  const badges = evaluateStudentBadges(stats);
  const priorityOrder: BadgeId[] = [
    'campus-hero',
    'fix-it-champion',
    'trusted-verifier',
    'voice-multiplier',
    'first-spotter',
  ];
  for (const id of priorityOrder) {
    const match = badges.find((b) => b.id === id && b.earned);
    if (match) return match.title;
  }
  return null;
}

export interface StudentIssueAggregateGroup {
  authorId: string;
  status: string;
  _count: {
    _all: number;
    rating?: number;
  };
  _sum?: {
    affectedStudentsCount?: number | null;
  };
  _max?: {
    affectedStudentsCount?: number | null;
  };
}

export interface StudentUpvoteAggregateGroup {
  userId: string;
  _count: {
    _all: number;
  };
}

export interface RankedContributorScore {
  id: string;
  rank: number;
  impactScore: number;
  reportsCount: number;
  resolvedCount: number;
  studentsHelped: number;
  topBadgeTitle: string | null;
}

/**
 * Computes deterministic, full-campus leaderboard rankings across all student
 * contributors from SQL-grouped issue and upvote aggregates.
 */
export function rankStudentContributors(
  issueGroups: ReadonlyArray<StudentIssueAggregateGroup>,
  upvoteGroups: ReadonlyArray<StudentUpvoteAggregateGroup>
): RankedContributorScore[] {
  const votesByUser = new Map<string, number>();
  for (const voteGroup of upvoteGroups) {
    votesByUser.set(voteGroup.userId, Math.max(0, voteGroup._count._all ?? 0));
  }

  const statsByStudent = new Map<string, StudentImpactStats>();
  for (const group of issueGroups) {
    if (group.status === 'REJECTED') continue;
    let stats = statsByStudent.get(group.authorId);
    if (!stats) {
      stats = {
        reportsCount: 0,
        resolvedCount: 0,
        totalAffectedHelped: 0,
        maxAffectedOnSingleReport: 0,
        votesGiven: votesByUser.get(group.authorId) ?? 0,
        verifiedWithFeedbackCount: 0,
      };
      statsByStudent.set(group.authorId, stats);
    }

    const count = Math.max(0, group._count._all ?? 0);
    stats.reportsCount += count;
    stats.totalAffectedHelped += Math.max(0, group._sum?.affectedStudentsCount ?? 0);

    const maxAffected = Math.max(0, group._max?.affectedStudentsCount ?? 0);
    if (maxAffected > stats.maxAffectedOnSingleReport) {
      stats.maxAffectedOnSingleReport = maxAffected;
    }

    if (group.status === 'RESOLVED') {
      stats.resolvedCount += count;
      stats.verifiedWithFeedbackCount += Math.max(0, group._count.rating ?? 0);
    }
  }

  const scored = Array.from(statsByStudent.entries()).map(([id, stats]) => ({
    id,
    impactScore: computeStudentImpactScore(stats),
    reportsCount: stats.reportsCount,
    resolvedCount: stats.resolvedCount,
    studentsHelped: stats.totalAffectedHelped,
    topBadgeTitle: getHighestEarnedBadgeTitle(stats),
  }));

  scored.sort((a, b) => {
    if (b.impactScore !== a.impactScore) return b.impactScore - a.impactScore;
    if (b.resolvedCount !== a.resolvedCount) return b.resolvedCount - a.resolvedCount;
    if (b.studentsHelped !== a.studentsHelped) return b.studentsHelped - a.studentsHelped;
    if (b.reportsCount !== a.reportsCount) return b.reportsCount - a.reportsCount;
    return a.id.localeCompare(b.id);
  });

  return scored.map((entry, idx) => ({
    rank: idx + 1,
    ...entry,
  }));
}
