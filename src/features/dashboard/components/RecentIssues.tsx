import { ChevronRight } from 'lucide-react';
import { Card , CardContent} from '@/components/ui/card';
import { cn, formatRelativeTime } from '@/lib/utils';
import type { IssueLike } from '@/lib/design-system';
import { ISSUE_CATEGORY_EMOJI, STATUS_CONFIG } from '@/lib/design-system';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { FileSearch } from 'lucide-react';

const PRIORITY_CONFIG: Record<string, { color: string; label: string }> = {
  LOW: { color: 'text-blue-500', label: 'Low' },
  MEDIUM: { color: 'text-amber-500', label: 'Medium' },
  HIGH: { color: 'text-orange-500', label: 'High' },
  CRITICAL: { color: 'text-red-500', label: 'Critical' },
};

export function RecentIssueRow({
  issue,
  onClick,
  showDepartment = false,
}: {
  issue: IssueLike;
  onClick?: () => void;
  showDepartment?: boolean;
}) {
  const emoji = ISSUE_CATEGORY_EMOJI[issue.category] ?? '📌';
  const priority = PRIORITY_CONFIG[issue.priority] ?? { color: 'text-muted-foreground', label: issue.priority };
  const status = STATUS_CONFIG[issue.status] ?? { text: 'text-muted-foreground', label: issue.status };

  const innerContent = (
    <>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-xl">
        {emoji}
      </div>
      <div className="min-w-0 flex-1">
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
      {onClick && (
        <ChevronRight className="ml-2 mt-2 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      )}
    </>
  );

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex items-start gap-3 rounded-lg p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 w-full text-left',
        'cursor-pointer hover:bg-secondary/40'
      )}
    >
      {innerContent}
    </button>
  ) : (
    <div
      className={cn(
        'group flex items-start gap-3 rounded-lg p-3 transition-colors',
      )}
    >
      {innerContent}
    </div>
  );
}

export function RecentIssues({
  title,
  subtitle,
  emptyMessage = 'No recent issues found.',
  issues,
  onIssueClick,
  showDepartment = false,
  isLoading = false,
}: {
  title: string;
  subtitle?: string;
  emptyMessage?: string;
  issues: IssueLike[];
  onIssueClick?: (issueId: string) => void;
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
              onClick={onIssueClick ? () => onIssueClick(issue.id) : undefined}
              showDepartment={showDepartment}
            />
          ))}
        </div>
      )}
    </CardContent>
    </Card>
  );
}
