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
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';
import { ChevronRight, Clock, MapPin, ThumbsUp } from 'lucide-react';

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
  const deptName = issue.assignedDepartment?.name?.trim();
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
        {/* Row 1: Category icon + non-wrapping ticket ID (left) | Priority + Status (right) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex shrink-0 items-center gap-2">
            <CategoryIconBadge category={issue.category} size="sm" />
            <span className="font-mono text-[11.5px] font-medium whitespace-nowrap text-muted-foreground">
              {ticketId}
            </span>
          </div>

          <div className="flex flex-wrap shrink-0 items-center justify-end gap-1.5">
            <PriorityBadge priority={issue.priority} />
            <StatusBadge status={issue.status} />
            {issue.blocker && <WorkBlockerBadge blocker={issue.blocker} compact />}
          </div>
        </div>

        {/* Row 2: Title + single clean location/department line */}
        <div className="mt-3 space-y-1">
          {onClick ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClick();
              }}
              className="relative z-10 text-left text-[15px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
            >
              {issue.title}
            </button>
          ) : (
            <h3 className="text-[15px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
              {issue.title}
            </h3>
          )}

          <p className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{issue.location}</span>
            {deptName && (
              <>
                <span aria-hidden="true" className="shrink-0">·</span>
                <span className="shrink-0 font-medium text-foreground/75">{deptName}</span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Row 3: Quiet timing/impact signal + single action */}
      <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-border/60 pt-2.5">
        <div className="flex min-w-0 items-center gap-2 text-[12px] tabular-nums text-muted-foreground">
          {isOverdue ? (
            <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-destructive">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              Overdue
            </span>
          ) : (
            <span className="whitespace-nowrap">
              {formatRelativeTime(issue.createdAt)}
            </span>
          )}

          {affected > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span
                className="truncate font-medium text-foreground/80"
                aria-label={`${affected} students affected`}
              >
                {affected.toLocaleString()} affected
              </span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {onUpvote ? (
            <button
              type="button"
              onClick={onUpvote}
              aria-label={hasUpvoted ? 'Remove support vote' : 'Add support vote'}
              aria-pressed={hasUpvoted}
              className={cn(
                'relative z-10 inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11.5px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                hasUpvoted
                  ? 'border-primary/30 bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:border-primary/25 hover:bg-secondary hover:text-foreground'
              )}
            >
              <ThumbsUp className={cn('h-3 w-3', hasUpvoted && 'fill-current')} />
              {votes}
            </button>
          ) : (
            <>
              {votes > 0 && (
                <span
                  className="inline-flex items-center gap-1 text-[11.5px] tabular-nums text-muted-foreground"
                  aria-label={`${votes} support votes`}
                >
                  <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                  {votes.toLocaleString()}
                </span>
              )}
              {(onClick || href) && (
                <span className="inline-flex items-center gap-0.5 text-[12px] font-medium text-muted-foreground transition-colors group-hover:text-primary">
                  Open
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
