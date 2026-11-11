'use client';

import { cn } from '@/lib/utils';
import {
  formatIssueTicketId,
  ISSUE_CATEGORY_EMOJI,
  IMPACT_LEVEL_STYLES,
  type IssueLike,
} from '@/lib/design-system';
import type { ImpactLevel } from '@/shared';
import { getSlaInfo } from '@/lib/sla';
import { StatusBadge } from '@/components/ui/status-badge';
import { Building2, MapPin, ThumbsUp, ChevronRight } from 'lucide-react';
import Link from 'next/link';

type IssueCardProps = {
  issue: IssueLike;
  getRouteUrl?: (id: string) => string;
  onUpvote?: (e: React.MouseEvent) => void;
  hasUpvoted?: boolean;
  className?: string;
  compact?: boolean;
};

export function IssueCard({
  issue,
  getRouteUrl,
  onUpvote,
  hasUpvoted,
  className,
  compact = false,
}: IssueCardProps) {
  const emoji = ISSUE_CATEGORY_EMOJI[issue.category] ?? '📋';
  const impact = IMPACT_LEVEL_STYLES[(issue.impactLevel ?? 'LOW') as ImpactLevel];
  const affected = issue.affectedStudentsCount ?? 0;
  const votes = issue.supportVotesCount ?? issue._count?.upvotes ?? 0;
  const dept = issue.assignedDepartment?.name ?? 'Not Assigned';
  const ticketId = formatIssueTicketId(issue.id, issue.category);
  const sla = getSlaInfo({ status: issue.status, priority: issue.priority, createdAt: issue.createdAt });

  const href = getRouteUrl ? getRouteUrl(issue.id) : undefined;

  return (
    <article
      className={cn(
        'group relative text-left w-full rounded-xl border border-border bg-card p-4 shadow-card transition-all hover:border-primary/20 hover:shadow-card-hover focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
        className
      )}
    >
      {href && (
        <Link href={href} className="absolute inset-0 z-0 rounded-xl focus:outline-none" aria-label={`View details for ${issue.title}`}>
          <span className="sr-only">View details</span>
        </Link>
      )}
      <div className="relative z-10 flex items-start gap-4 pointer-events-none">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-xl">
          {emoji}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <p className="font-mono text-[11px] font-medium text-muted-foreground">{ticketId}</p>
              <h3 className="text-[15px] font-semibold leading-snug text-foreground group-hover:text-primary">
                {issue.title}
              </h3>
            </div>
            <StatusBadge status={issue.status} />
          </div>

          {!compact && (
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                impact.bg,
                impact.text,
                impact.border
              )}
            >
              🔥 {impact.label}
            </span>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-secondary-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {issue.location}{issue.latitude != null && issue.longitude != null ? ' · pinned' : ''}
            </span>
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              {dept}
            </span>
            <span className="text-muted-foreground">
              {new Date(issue.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
            <span className={cn(
              'rounded-full px-2 py-0.5 text-[11px] font-semibold',
              sla.state === 'overdue'
                ? 'bg-destructive/10 text-destructive'
                : sla.state === 'due-soon'
                  ? 'bg-amber-500/10 text-amber-700'
                  : sla.state === 'resolved'
                    ? 'bg-emerald-500/10 text-emerald-700'
                    : 'bg-primary/10 text-primary'
            )}>
              SLA: {sla.statusText}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[12px] font-medium text-foreground">
            {affected > 0 && (
              <span aria-label={`${affected} students affected`}>
                🙋 {affected.toLocaleString()} Students Affected
              </span>
            )}
            <span aria-label={`${votes} support votes`}>
              👍 {votes.toLocaleString()} Support Votes
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2 pointer-events-auto">
          {onUpvote && (
            <button
              type="button"
              onClick={onUpvote}
              aria-label={hasUpvoted ? 'Remove support vote' : 'Add support vote'}
              aria-pressed={hasUpvoted}
              className={cn(
                'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 relative z-20',
                hasUpvoted
                  ? 'border-primary/20 bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
            >
              <ThumbsUp className={cn('h-3.5 w-3.5', hasUpvoted && 'fill-current')} />
              {votes}
            </button>
          )}
          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      </div>

    </article>
  );
}
