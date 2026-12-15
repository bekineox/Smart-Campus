import type { IssueStatus, Priority } from '@smart-campus/shared';
import {
  buildStudentImpactStatsFromIssues,
  computeStudentImpactScore,
} from '@/features/dashboard/utils/campus-impact';

export type ProfileIssue = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: IssueStatus;
  priority: Priority;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  authorId: string;
  assignedDepartmentId?: string | null;
  assignedStaffId?: string | null;
  afterImageUrl?: string | null;
  rating?: number | null;
  resolutionFeedback?: string | null;
  affectedStudentsCount?: number;
  supportVotesCount?: number;
  createdAt: string | Date;
  updatedAt: string | Date;
  assignedDepartment?: { name: string } | null;
  upvotes?: { id: string }[];
  hasUpvoted?: boolean;
  _count?: { upvotes: number };
};

export type UpvoteCountSource = {
  supportVotesCount?: number | null;
  _count?: { upvotes?: number | null } | null;
  upvotes?: ReadonlyArray<unknown> | null;
};

/**
 * Resolves the total support-vote count for an issue across serialized `/api/issues`
 * responses (`supportVotesCount` / `_count.upvotes`) and full relation payloads (`upvotes`).
 */
export function getIssueUpvoteCount(issue: UpvoteCountSource): number {
  const supportVotes =
    typeof issue.supportVotesCount === 'number' && Number.isFinite(issue.supportVotesCount)
      ? issue.supportVotesCount
      : 0;
  const relationCount =
    typeof issue._count?.upvotes === 'number' && Number.isFinite(issue._count.upvotes)
      ? issue._count.upvotes
      : 0;
  const arrayCount = Array.isArray(issue.upvotes) ? issue.upvotes.length : 0;

  return Math.max(0, supportVotes, relationCount, arrayCount);
}

export type ProfileStatsInput = UpvoteCountSource & {
  status: string;
  affectedStudentsCount?: number | null;
  rating?: number | null;
};

export function computeStudentProfileStats(
  myIssues: ReadonlyArray<ProfileStatsInput>,
  options?: {
    votesGiven?: number;
    impactScoreOverride?: number | null;
  }
) {
  const reportsSubmitted = myIssues.length;
  const reportsResolved = myIssues.filter((i) => i.status === 'RESOLVED').length;
  const upvotesReceived = myIssues.reduce(
    (sum, issue) => sum + getIssueUpvoteCount(issue),
    0
  );
  const impactStats = buildStudentImpactStatsFromIssues(
    myIssues,
    options?.votesGiven ?? 0
  );
  const computedImpactScore = computeStudentImpactScore(impactStats);
  const reputationPoints =
    typeof options?.impactScoreOverride === 'number' &&
    Number.isFinite(options.impactScoreOverride)
      ? options.impactScoreOverride
      : computedImpactScore;

  return {
    reportsSubmitted,
    reportsResolved,
    upvotesReceived,
    reputationPoints,
    impactStats,
  };
}

// Status config mapping for issues list
export const statusConfig: Record<string, { label: string; class: string; dot: string }> = {
  REPORTED: {
    label: 'Reported',
    class: 'text-[var(--color-status-open-fg)] bg-[var(--color-status-open)] border-[var(--color-status-open-fg)]/20 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-500/30',
    dot: 'bg-[var(--color-status-open-fg)] dark:bg-emerald-400',
  },
  ASSIGNED: {
    label: 'Assigned',
    class: 'text-[var(--color-status-assigned-fg)] bg-[var(--color-status-assigned)] border-[var(--color-status-assigned-fg)]/20 dark:text-violet-300 dark:bg-violet-500/15 dark:border-violet-500/30',
    dot: 'bg-[var(--color-status-assigned-fg)] dark:bg-violet-400',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    class: 'text-[var(--color-status-progress-fg)] bg-[var(--color-status-progress)] border-[var(--color-status-progress-fg)]/20 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-500/30',
    dot: 'bg-[var(--color-status-progress-fg)] dark:bg-amber-400',
  },
  VERIFICATION: {
    label: 'Verification',
    class: 'text-[var(--color-status-verification-fg)] bg-[var(--color-status-verification)] border-[var(--color-status-verification-fg)]/20 dark:text-[#7FE0C7] dark:bg-teal-500/15 dark:border-teal-400/35',
    dot: 'bg-[var(--color-status-verification-fg)] dark:bg-[#7FE0C7]',
  },
  RESOLVED: {
    label: 'Resolved',
    class: 'text-[var(--color-status-resolved-fg)] bg-[var(--color-status-resolved)] border-[var(--color-status-resolved-fg)]/20 dark:text-[#7FE0C7] dark:bg-emerald-500/15 dark:border-emerald-500/30',
    dot: 'bg-[var(--color-status-resolved-fg)] dark:bg-[#7FE0C7]',
  },
  REJECTED: {
    label: 'Rejected',
    class: 'text-[var(--color-status-critical-fg)] bg-[var(--color-status-critical)] border-[var(--color-status-critical-fg)]/20 dark:text-rose-300 dark:bg-rose-500/15 dark:border-rose-500/30',
    dot: 'bg-[var(--color-status-critical-fg)] dark:bg-rose-400',
  },
};

export const categoryEmoji: Record<string, string> = {
  DORMITORY: '🏠',
  WATER: '💧',
  ELECTRICITY: '⚡',
  CLASSROOM: '📚',
  CAFETERIA: '🍽️',
  ENVIRONMENT: '🌿',
  SECURITY: '🔒',
};
