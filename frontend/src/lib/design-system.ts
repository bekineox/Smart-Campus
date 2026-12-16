import type { ImpactLevel, IssueBlockerInfo } from '@/shared';
import { IMPACT_LEVEL_RANK } from '@/shared';
import { getCategoryTicketPrefix } from '@/features/issues/utils/categories';

/** Smart Campus design tokens (mirrors globals.css) */
export const brand = {
  primary: '#09090B',
  primaryHover: '#18181B',
  accentSignal: '#3B82F6',
  accentSignalDark: '#60A5FA',
  amber: '#D97706',
  success: '#059669',
  critical: '#E11D48',
  background: '#F4F5F7',
  surface: '#FFFFFF',
  surfaceDark: '#111116',
  border: '#E4E4E7',
  textPrimary: '#09090B',
  textSecondary: '#3F3F46',
  textMuted: '#52525B',
} as const;

export type IssueStatus =
  | 'REPORTED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'VERIFICATION'
  | 'RESOLVED'
  | 'REJECTED';

export const STATUS_CONFIG: Record<
  IssueStatus,
  { label: string; bg: string; text: string; border: string; dot: string; pulse?: boolean }
> = {
  REPORTED: {
    label: 'Open',
    bg: 'bg-[var(--color-status-open)]',
    text: 'text-[var(--color-status-open-fg)]',
    border: 'border-[var(--color-status-open-border)]',
    dot: 'bg-[var(--color-status-open-fg)]',
    pulse: true,
  },
  ASSIGNED: {
    label: 'Assigned',
    bg: 'bg-[var(--color-status-assigned)]',
    text: 'text-[var(--color-status-assigned-fg)]',
    border: 'border-[var(--color-status-assigned-border)]',
    dot: 'bg-[var(--color-status-assigned-fg)]',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    bg: 'bg-[var(--color-status-progress)]',
    text: 'text-[var(--color-status-progress-fg)]',
    border: 'border-[var(--color-status-progress-border)]',
    dot: 'bg-[var(--color-status-progress-fg)]',
    pulse: true,
  },
  VERIFICATION: {
    label: 'Verification',
    bg: 'bg-[var(--color-status-verification)]',
    text: 'text-[var(--color-status-verification-fg)]',
    border: 'border-[var(--color-status-verification-border)]',
    dot: 'bg-[var(--color-status-verification-fg)]',
    pulse: true,
  },
  RESOLVED: {
    label: 'Resolved',
    bg: 'bg-[var(--color-status-resolved)]',
    text: 'text-[var(--color-status-resolved-fg)]',
    border: 'border-[var(--color-status-resolved-border)]',
    dot: 'bg-[var(--color-status-resolved-fg)]',
  },
  REJECTED: {
    label: 'Rejected',
    bg: 'bg-[var(--color-status-critical)]',
    text: 'text-[var(--color-status-critical-fg)]',
    border: 'border-[var(--color-status-critical-border)]',
    dot: 'bg-[var(--color-status-critical-fg)]',
  },
};

export const ISSUE_CATEGORY_EMOJI: Record<string, string> = {
  DORMITORY: '🏠',
  WATER: '🚰',
  ELECTRICITY: '⚡',
  CLASSROOM: '📚',
  CAFETERIA: '🍽️',
  ENVIRONMENT: '🌿',
  SECURITY: '🔒',
};

export const IMPACT_LEVEL_STYLES: Record<
  ImpactLevel,
  { label: string; bg: string; text: string; border: string }
> = {
  LOW: {
    label: 'Low Impact',
    bg: 'bg-[var(--color-status-resolved)]',
    text: 'text-[var(--color-status-resolved-fg)]',
    border: 'border-[var(--color-status-resolved-border)]',
  },
  MEDIUM: {
    label: 'Medium Impact',
    bg: 'bg-[var(--color-status-progress)]',
    text: 'text-[var(--color-status-progress-fg)]',
    border: 'border-[var(--color-status-progress-border)]',
  },
  HIGH: {
    label: 'High Impact',
    bg: 'bg-orange-500/10',
    text: 'text-orange-700 dark:text-orange-300',
    border: 'border-orange-500/25',
  },
  CRITICAL: {
    label: 'Critical Impact',
    bg: 'bg-[var(--color-status-critical)]',
    text: 'text-[var(--color-status-critical-fg)]',
    border: 'border-[var(--color-status-critical-border)]',
  },
};

/** Format a display ticket ID e.g. #WTR-1024 */
export function formatIssueTicketId(id: string, category?: string): string {
  const prefix = getCategoryTicketPrefix(category);
  const suffix = id.replace(/\D/g, '').slice(-4).padStart(4, '0');
  return `#${prefix}-${suffix}`;
}

export type IssueLike = {
  id: string;
  title: string;
  category: string;
  status: IssueStatus;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  description: string;
  createdAt: string;
  updatedAt: string;
  authorId?: string;
  affectedStudentsCount?: number;
  supportVotesCount?: number;
  impactLevel?: ImpactLevel;
  priority: string;
  assignedDepartment?: { name?: string } | null;
  _count?: { upvotes: number };
  hasUpvoted?: boolean;
  author?: { name?: string };
  blocker?: IssueBlockerInfo | null;
  escalationCount?: number;
  escalatedAt?: string | null;
};

export function computeTrendingScore(issue: IssueLike): number {
  const impact = IMPACT_LEVEL_RANK[issue.impactLevel ?? 'LOW'] ?? 1;
  const affected = issue.affectedStudentsCount ?? 0;
  const votes = issue.supportVotesCount ?? issue._count?.upvotes ?? 0;
  const recency = new Date(issue.updatedAt).getTime() / 1_000_000_000;
  return impact * 1_000_000 + affected * 1_000 + votes * 10 + recency;
}

export function getTrendingIssues(issues: IssueLike[], limit = 5): IssueLike[] {
  const active = issues.filter(
    (i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED'
  );
  return [...active]
    .sort((a, b) => computeTrendingScore(b) - computeTrendingScore(a))
    .slice(0, limit);
}
