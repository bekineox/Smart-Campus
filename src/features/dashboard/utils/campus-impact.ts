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
    stats.reportsCount * 10 +
    stats.resolvedCount * 20 +
    stats.totalAffectedHelped * 2 +
    stats.votesGiven * 3 +
    stats.verifiedWithFeedbackCount * 15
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
