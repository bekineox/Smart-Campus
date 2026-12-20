import type { ReactNode } from 'react';
import Link from 'next/link';
import { Building2, ChevronRight, FileSearch, MapPin } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { cn, formatRelativeTime } from '@/lib/utils';
import { formatIssueTicketId, type IssueLike } from '@/lib/design-system';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';

export function RecentIssueRow({
  issue,
  getRouteUrl,
  onIssueClick,
  showDepartment = false,
}: {
  issue: IssueLike;
  getRouteUrl?: (id: string) => string;
  onIssueClick?: (id: string) => void;
  showDepartment?: boolean;
}) {
  const href = getRouteUrl ? getRouteUrl(issue.id) : undefined;
  const isInteractive = Boolean(href || onIssueClick);
  const ticketId = formatIssueTicketId(issue.id, issue.category);

  return (
    <article
      className={cn(
        'group relative flex items-start gap-3.5 px-5 py-3.5 transition-colors duration-150',
        isInteractive ? 'hover:bg-[var(--surface-hover)] focus-within:ring-2 focus-within:ring-ring focus-within:ring-inset' : ''
      )}
    >
      {href ? (
        <Link href={href} className="absolute inset-0 z-0 focus:outline-none" aria-label={`View details for ${issue.title}`}>
          <span className="sr-only">View details</span>
        </Link>
      ) : onIssueClick ? (
        <button
          type="button"
          onClick={() => onIssueClick(issue.id)}
          className="absolute inset-0 z-0 cursor-pointer focus:outline-none"
          aria-label={`View details for ${issue.title}`}
        >
          <span className="sr-only">View details</span>
        </button>
      ) : null}

      <div className="pointer-events-none relative z-10 mt-0.5">
        <CategoryIconBadge category={issue.category} size="sm" />
      </div>
      <div className="pointer-events-none relative z-10 min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="shrink-0 font-mono text-[12px] font-medium text-muted-foreground">
              {ticketId}
            </span>
            <p className="truncate text-[13px] font-semibold leading-snug text-foreground transition-colors group-hover:text-[var(--accent-signal-foreground)]">
              {issue.title}
            </p>
          </div>
          <span className="shrink-0 pt-0.5 font-mono text-[12px] font-medium whitespace-nowrap tabular-nums text-muted-foreground">
            {formatRelativeTime(issue.createdAt)}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
          <StatusBadge status={issue.status} className="px-1.5 py-0.5 text-[12px]" />
          <PriorityBadge priority={issue.priority} className="px-1.5 py-0.5 text-[12px]" />
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{issue.location}</span>
          </span>
          {showDepartment && issue.assignedDepartment?.name && (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Building2 className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{issue.assignedDepartment.name}</span>
            </span>
          )}
        </div>
      </div>
      {isInteractive && (
        <ChevronRight className="pointer-events-none relative z-10 mt-1.5 ml-1 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      )}
    </article>
  );
}

export function RecentIssues({
  title,
  subtitle,
  emptyMessage = 'No recent issues found.',
  issues,
  getRouteUrl,
  onIssueClick,
  showDepartment = false,
  isLoading = false,
  headerAction,
  emptyAction,
}: {
  title: string;
  subtitle?: string;
  emptyMessage?: string;
  issues: IssueLike[];
  getRouteUrl?: (id: string) => string;
  onIssueClick?: (id: string) => void;
  showDepartment?: boolean;
  isLoading?: boolean;
  headerAction?: ReactNode;
  /** Primary action rendered inside the empty state. */
  emptyAction: ReactNode;
}) {
  return (
    <Card className="py-0" elevation="primary">
      <div className="flex items-start justify-between gap-3 border-b border-border/70 px-5 py-4">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-foreground">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{subtitle}</p>}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3 px-4 py-3">
                <div className="h-8 w-8 shrink-0 animate-pulse rounded-md bg-muted" />
                <div className="min-w-0 flex-1 space-y-2 py-0.5">
                  <div className="h-3.5 w-4/5 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : issues.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={FileSearch}
              title="No issues to display"
              description={emptyMessage}
              action={emptyAction}
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {issues.map((issue) => (
              <RecentIssueRow
                key={issue.id}
                issue={issue}
                getRouteUrl={getRouteUrl}
                onIssueClick={onIssueClick}
                showDepartment={showDepartment}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
