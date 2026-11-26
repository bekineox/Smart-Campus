'use client';

import { cn } from '@/lib/utils';
import Link from 'next/link';
import {
  formatIssueTicketId,
  IMPACT_LEVEL_STYLES,
  type IssueLike,
} from '@/lib/design-system';
import type { ImpactLevel } from '@/shared';
import { getSlaInfo } from '@/features/issues/utils/sla';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { Building2, ChevronRight, Flame, MapPin, ThumbsUp, Users } from 'lucide-react';

type IssueCardProps = {
  issue: IssueLike;
  href?: string;
  onClick?: () => void;
  onUpvote?: (e: React.MouseEvent) => void;
  hasUpvoted?: boolean;
  className?: string;
  compact?: boolean;
};

export function IssueCard({
  issue,
  href,
  onClick,
  onUpvote,
  hasUpvoted,
  className,
  compact = false,
}: IssueCardProps) {
  const impact = IMPACT_LEVEL_STYLES[(issue.impactLevel ?? 'LOW') as ImpactLevel];
  const affected = issue.affectedStudentsCount ?? 0;
  const votes = issue.supportVotesCount ?? issue._count?.upvotes ?? 0;
  const dept = issue.assignedDepartment?.name ?? 'Not Assigned';
  const ticketId = formatIssueTicketId(issue.id, issue.category);
  const sla = getSlaInfo({ status: issue.status, priority: issue.priority, createdAt: issue.createdAt });

  return (
    <article
      onClick={!href ? onClick : undefined}
      className={cn(
        'group relative w-full rounded-lg border border-border bg-card p-4 text-left shadow-xs transition-all hover:border-primary/30 hover:shadow-sm',
        (onClick || href) && 'cursor-pointer',
        className
      )}
    >
      {href && (
        <Link
          href={href}
          className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={`View details for ${issue.title}`}
        />
      )}
      <div className="flex items-start gap-4">
        <CategoryIconBadge category={issue.category} size="lg" />

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <p className="font-mono text-[11px] font-medium text-muted-foreground">{ticketId}</p>
              {onClick ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClick();
                  }}
                  className="text-left text-[15px] font-semibold leading-snug text-foreground group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
                >
                  {issue.title}
                </button>
              ) : (
                <h3 className="text-[15px] font-semibold leading-snug text-foreground">
                  {issue.title}
                </h3>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <PriorityBadge priority={issue.priority} />
              <StatusBadge status={issue.status} />
            </div>
          </div>

          {!compact && (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                impact.bg,
                impact.text,
                impact.border
              )}
            >
              <Flame className="h-3 w-3" aria-hidden="true" />
              {impact.label}
            </span>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-secondary-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              {issue.location}{issue.latitude != null && issue.longitude != null ? ' · pinned' : ''}
            </span>
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              {dept}
            </span>
            <span className="text-muted-foreground">
              {new Date(issue.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                sla.state === 'overdue'
                  ? 'bg-destructive/10 text-destructive'
                  : sla.state === 'due-soon'
                    ? 'bg-[var(--color-status-progress)] text-[var(--color-status-progress-fg)]'
                    : sla.state === 'resolved'
                      ? 'bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]'
                      : 'bg-primary/10 text-primary'
              )}
            >
              SLA: {sla.statusText}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[12px] font-medium text-muted-foreground">
            {affected > 0 && (
              <span
                className="inline-flex items-center gap-1.5"
                aria-label={`${affected} students affected`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {affected.toLocaleString()} Students Affected
              </span>
            )}
            <span
              className="inline-flex items-center gap-1.5"
              aria-label={`${votes} support votes`}
            >
              <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
              {votes.toLocaleString()} Support Votes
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
                'relative z-10 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                hasUpvoted
                  ? 'border-primary/25 bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
            >
              <ThumbsUp className={cn('h-3.5 w-3.5', hasUpvoted && 'fill-current')} />
              {votes}
            </button>
          )}
          {(onClick || href) && (
            <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          )}
        </div>
      </div>
    </article>
  );
}
