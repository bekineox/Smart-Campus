import type { ReactNode } from 'react';
import Link from 'next/link';
import { Building2, ChevronRight, FileSearch, MapPin } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { cn, formatRelativeTime } from '@/lib/utils';
import type { IssueLike } from '@/lib/design-system';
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

  return (
    <article
      className={cn(
        'group relative flex items-start gap-3.5 px-4 py-3.5 transition-colors',
        isInteractive ? 'hover:bg-[var(--surface-mint)]/35 focus-within:ring-2 focus-within:ring-ring focus-within:ring-inset' : ''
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
          className="absolute inset-0 z-0 focus:outline-none cursor-pointer"
          aria-label={`View details for ${issue.title}`}
        >
          <span className="sr-only">View details</span>
        </button>
      ) : null}

      <div className="relative z-10 mt-0.5 pointer-events-none">
        <CategoryIconBadge category={issue.category} size="sm" />
      </div>
      <div className="relative z-10 min-w-0 flex-1 pointer-events-none">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[13.5px] font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">
            {issue.title}
          </p>
          <span className="shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground whitespace-nowrap pt-0.5">
            {formatRelativeTime(issue.createdAt)}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <StatusBadge status={issue.status} className="text-[10px] px-2 py-0.5" />
          <PriorityBadge priority={issue.priority} className="text-[10px] px-2 py-0.5" />
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{issue.location}</span>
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
        <ChevronRight className="relative z-10 ml-1 mt-1.5 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 pointer-events-none" />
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
}) {
  return (
    <Card className="py-0">
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-foreground">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[12px] text-muted-foreground">{subtitle}</p>}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="divide-y divide-border/60">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3.5 px-4 py-3.5">
                <div className="h-8 w-8 shrink-0 rounded-lg bg-secondary animate-pulse" />
                <div className="min-w-0 flex-1 space-y-2 py-0.5">
                  <div className="h-4 w-4/5 rounded bg-secondary animate-pulse" />
                  <div className="h-3.5 w-1/2 rounded bg-secondary animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : issues.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={FileSearch}
              title="No issues to display"
              description={emptyMessage}
            />
          </div>
        ) : (
          <div className="divide-y divide-border/60">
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
