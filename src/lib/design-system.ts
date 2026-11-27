import type { ImpactLevel, IssueBlockerInfo } from '@/shared';
import { IMPACT_LEVEL_RANK } from '@/shared';

/** Smart Campus brand & status tokens (mirrors globals.css) */
export const brand = {
  primary: '#1D63DC',
  purple: '#7C3AED',
  teal: '#0284C7',
  amber: '#D97706',
  success: '#16A34A',
  critical: '#E11D48',
  background: '#F6F8FC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  textPrimary: '#1E293B',
  textSecondary: '#334155',
  textMuted: '#4B5B73',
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
  { label: string; bg: string; text: string; dot: string }
> = {
  REPORTED: { label: 'Open', bg: 'bg-[var(--color-status-open)]', text: 'text-[var(--color-status-open-fg)]', dot: 'bg-[var(--color-status-open-fg)]' },
  ASSIGNED: { label: 'Assigned', bg: 'bg-[var(--color-status-assigned)]', text: 'text-[var(--color-status-assigned-fg)]', dot: 'bg-[var(--color-status-assigned-fg)]' },
  IN_PROGRESS: { label: 'In Progress', bg: 'bg-[var(--color-status-progress)]', text: 'text-[var(--color-status-progress-fg)]', dot: 'bg-[var(--color-status-progress-fg)]' },
  VERIFICATION: { label: 'Verification', bg: 'bg-[var(--color-status-verification)]', text: 'text-[var(--color-status-verification-fg)]', dot: 'bg-[var(--color-status-verification-fg)]' },
  RESOLVED: { label: 'Resolved', bg: 'bg-[var(--color-status-resolved)]', text: 'text-[var(--color-status-resolved-fg)]', dot: 'bg-[var(--color-status-resolved-fg)]' },
  REJECTED: { label: 'Rejected', bg: 'bg-[var(--color-status-critical)]', text: 'text-[var(--color-status-critical-fg)]', dot: 'bg-[var(--color-status-critical-fg)]' },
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
  LOW: { label: 'Low Impact', bg: 'bg-[var(--color-status-resolved)]', text: 'text-[var(--color-status-resolved-fg)]', border: 'border-[var(--color-status-resolved-fg)]/20' },
  MEDIUM: { label: 'Medium Impact', bg: 'bg-[var(--color-status-progress)]', text: 'text-[var(--color-status-progress-fg)]', border: 'border-[var(--color-status-progress-fg)]/20' },
  HIGH: { label: 'High Impact', bg: 'bg-[#FFEDD5]', text: 'text-[#C2410C]', border: 'border-[#FED7AA]' },
  CRITICAL: { label: 'Critical Impact', bg: 'bg-[var(--color-status-critical)]', text: 'text-[var(--color-status-critical-fg)]', border: 'border-[var(--color-status-critical-fg)]/20' },
};

const CATEGORY_PREFIX: Record<string, string> = {
  DORMITORY: 'DRM',
  WATER: 'WTR',
  ELECTRICITY: 'ELE',
  CLASSROOM: 'CLS',
  CAFETERIA: 'CAF',
  ENVIRONMENT: 'ENV',
  SECURITY: 'SEC',
};

/** Format a display ticket ID e.g. #WTR-1024 */
export function formatIssueTicketId(id: string, category?: string): string {
  const prefix = category ? (CATEGORY_PREFIX[category] ?? 'ISS') : 'ISS';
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
