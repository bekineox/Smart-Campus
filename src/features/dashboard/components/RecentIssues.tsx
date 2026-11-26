import Link from 'next/link';
import { ChevronRight, FileSearch } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { cn, formatRelativeTime } from '@/lib/utils';
import type { IssueLike } from '@/lib/design-system';
import { STATUS_CONFIG } from '@/lib/design-system';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';

const PRIORITY_CONFIG: Record<string, { color: string; label: string }> = {
  LOW: { color: 'text-blue-500', label: 'Low' },
  MEDIUM: { color: 'text-amber-500', label: 'Medium' },
  HIGH: { color: 'text-orange-500', label: 'High' },
  CRITICAL: { color: 'text-red-500', label: 'Critical' },
};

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
  const priority = PRIORITY_CONFIG[issue.priority] ?? { color: 'text-muted-foreground', label: issue.priority };
  const status = STATUS_CONFIG[issue.status] ?? { text: 'text-muted-foreground', label: issue.status };
  const href = getRouteUrl ? getRouteUrl(issue.id) : undefined;
  const isInteractive = Boolean(href || onIssueClick);

  return (
    <article
      className={cn(
        'group relative flex items-start gap-3 rounded-lg p-3 transition-colors',
        isInteractive ? 'hover:bg-secondary/40 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2' : ''
      )}
    >
      {href ? (
        <Link href={href} className="absolute inset-0 z-0 rounded-lg focus:outline-none" aria-label={`View details for ${issue.title}`}>
          <span className="sr-only">View details</span>
        </Link>
      ) : onIssueClick ? (
        <button
          type="button"
          onClick={() => onIssueClick(issue.id)}
          className="absolute inset-0 z-0 rounded-lg focus:outline-none cursor-pointer"
          aria-label={`View details for ${issue.title}`}
        >
          <span className="sr-only">View details</span>
        </button>
      ) : null}

      <div className="relative z-10 pointer-events-none">
        <CategoryIconBadge category={issue.category} />
      </div>
      <div className="relative z-10 min-w-0 flex-1 pointer-events-none">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[13px] font-semibold text-foreground group-hover:text-primary transition-colors">
            {issue.title}
          </p>
          <span className="shrink-0 text-[11px] text-muted-foreground whitespace-nowrap">
            {formatRelativeTime(issue.createdAt)}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
          <span className={cn('font-semibold', priority.color)}>{priority.label}</span>
          <span className="text-muted-foreground/40">•</span>
          <span className="truncate text-muted-foreground">{issue.location}</span>
          <span className="text-muted-foreground/40">•</span>
          <span className={cn('font-medium', status.text)}>{status.label}</span>
          {showDepartment && issue.assignedDepartment?.name && (
            <>
              <span className="text-muted-foreground/40">•</span>
              <span className="truncate text-muted-foreground">{issue.assignedDepartment.name}</span>
            </>
          )}
        </div>
      </div>
      {isInteractive && (
        <ChevronRight className="relative z-10 ml-2 mt-2 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 pointer-events-none" />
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
}: {
  title: string;
  subtitle?: string;
  emptyMessage?: string;
  issues: IssueLike[];
  getRouteUrl?: (id: string) => string;
  onIssueClick?: (id: string) => void;
  showDepartment?: boolean;
  isLoading?: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-5">
      <div className="mb-4">
        <h2 className="text-[14px] font-bold text-foreground">{title}</h2>
        {subtitle && <p className="mt-1 text-[12px] text-muted-foreground">{subtitle}</p>}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 rounded-lg p-3">
              <div className="h-10 w-10 shrink-0 rounded-lg bg-secondary animate-pulse" />
              <div className="min-w-0 flex-1 space-y-2 py-1">
                <div className="h-4 w-3/4 rounded bg-secondary animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-secondary animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : issues.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title="No recent issues"
          description={emptyMessage}
        />
      ) : (
        <div className="flex flex-col gap-1">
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
