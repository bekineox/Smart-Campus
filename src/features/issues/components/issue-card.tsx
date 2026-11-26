'use client';

import { cn, formatRelativeTime } from '@/lib/utils';
import Link from 'next/link';
import {
  formatIssueTicketId,
  type IssueLike,
} from '@/lib/design-system';
import { getSlaInfo } from '@/features/issues/utils/sla';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { Building2, ChevronRight, Clock, MapPin, ThumbsUp, Users } from 'lucide-react';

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
}: IssueCardProps) {
  const affected = issue.affectedStudentsCount ?? 0;
  const votes = issue.supportVotesCount ?? issue._count?.upvotes ?? 0;
  const dept = issue.assignedDepartment?.name ?? 'Unassigned';
  const ticketId = formatIssueTicketId(issue.id, issue.category);
  const sla = getSlaInfo({
    status: issue.status,
    priority: issue.priority,
    createdAt: issue.createdAt,
  });
  const isOverdue = sla.state === 'overdue';

  return (
    <article
      onClick={!href ? onClick : undefined}
      className={cn(
        'group relative flex h-full w-full flex-col justify-between rounded-lg border border-border bg-card p-4 text-left shadow-xs transition-all duration-150 hover:border-primary/35 hover:shadow-sm',
        (onClick || href) && 'cursor-pointer',
        className
      )}
    >
      {href && (
        <Link
          href={href}
          className="absolute inset-0 z-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={`View details for ${issue.title}`}
        />
      )}

      <div>
        {/* Header: category icon, ticket id, timestamp + priority & status badges */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <CategoryIconBadge category={issue.category} size="sm" />
            <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-muted-foreground">
              <span className="font-mono font-medium text-muted-foreground">
                {ticketId}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums whitespace-nowrap">
                {formatRelativeTime(issue.createdAt)}
              </span>
              {isOverdue && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-destructive">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    Overdue
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <PriorityBadge priority={issue.priority} />
            <StatusBadge status={issue.status} />
          </div>
        </div>

        {/* Title & core metadata */}
        <div className="mt-3 space-y-1.5">
          {onClick ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClick();
              }}
              className="relative z-10 text-left text-[15px] font-semibold leading-snug text-foreground group-hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
            >
              {issue.title}
            </button>
          ) : (
            <h3 className="text-[15px] font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">
              {issue.title}
            </h3>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{issue.location}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{dept}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Footer: clean impact signal + single vote/navigation action */}
      <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
        <div className="flex items-center gap-3 text-[12px] tabular-nums text-muted-foreground">
          {affected > 0 ? (
            <span
              className="inline-flex items-center gap-1.5 font-medium text-foreground/80"
              aria-label={`${affected} students affected`}
            >
              <Users className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              {affected.toLocaleString()} affected
            </span>
          ) : (
            <span>
              {new Date(issue.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          )}

          {!onUpvote && (
            <span
              className="inline-flex items-center gap-1.5"
              aria-label={`${votes} support votes`}
            >
              <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
              {votes.toLocaleString()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onUpvote && (
            <button
              type="button"
              onClick={onUpvote}
              aria-label={hasUpvoted ? 'Remove support vote' : 'Add support vote'}
              aria-pressed={hasUpvoted}
              className={cn(
                'relative z-10 inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                hasUpvoted
                  ? 'border-primary/30 bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:border-primary/25 hover:bg-secondary hover:text-foreground'
              )}
            >
              <ThumbsUp className={cn('h-3.5 w-3.5', hasUpvoted && 'fill-current')} />
              {votes}
            </button>
          )}
          {(onClick || href) && !onUpvote && (
            <span className="inline-flex items-center gap-0.5 text-[12px] font-medium text-muted-foreground group-hover:text-primary transition-colors">
              Open
              <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
