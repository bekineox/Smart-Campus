import type { ImpactLevel } from '@/shared';
import { IMPACT_LEVEL_RANK } from '@/shared';

/** Smart Campus brand & status tokens (mirrors globals.css) */
export const brand = {
  primary: '#1B4FD8',
  teal: '#0D9488',
  amber: '#F59E0B',
  success: '#16A34A',
  critical: '#DC2626',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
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
  REPORTED: { label: 'Open', bg: 'bg-status-open', text: 'text-status-open-fg', dot: 'bg-[#1D4ED8]' },
  ASSIGNED: { label: 'Assigned', bg: 'bg-status-assigned', text: 'text-status-assigned-fg', dot: 'bg-[#0369A1]' },
  IN_PROGRESS: { label: 'In Progress', bg: 'bg-status-progress', text: 'text-status-progress-fg', dot: 'bg-[#B45309]' },
  VERIFICATION: { label: 'Verification', bg: 'bg-status-verification', text: 'text-status-verification-fg', dot: 'bg-[#6D28D9]' },
  RESOLVED: { label: 'Resolved', bg: 'bg-status-resolved', text: 'text-status-resolved-fg', dot: 'bg-[#15803D]' },
  REJECTED: { label: 'Rejected', bg: 'bg-status-critical', text: 'text-status-critical-fg', dot: 'bg-[#B91C1C]' },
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
  LOW: { label: 'Low Impact', bg: 'bg-[#DCFCE7]', text: 'text-[#15803D]', border: 'border-[#BBF7D0]' },
  MEDIUM: { label: 'Medium Impact', bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]', border: 'border-[#FDE68A]' },
  HIGH: { label: 'High Impact', bg: 'bg-[#FFEDD5]', text: 'text-[#C2410C]', border: 'border-[#FED7AA]' },
  CRITICAL: { label: 'Critical Impact', bg: 'bg-[#FEE2E2]', text: 'text-[#B91C1C]', border: 'border-[#FECACA]' },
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
  upvotes?: Array<{ userId: string }>;
  author?: { name?: string };
};

/** Rank issues for Campus Pulse: impact → affected → votes → recency */
export function computeTrendingScore(issue: IssueLike): number {
  const impact = IMPACT_LEVEL_RANK[issue.impactLevel ?? 'LOW'] ?? 1;
  const affected = issue.affectedStudentsCount ?? 0;
  const votes = issue.supportVotesCount ?? issue.upvotes?.length ?? 0;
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
