import Link from 'next/link';
import { Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { IssueLike } from '@/lib/design-system';
import { IMPACT_LEVEL_STYLES } from '@/lib/design-system';
import { formatRelativeTime } from '@/lib/utils';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';

export function ImpactWidget({
  issues,
  isLoading = false,
  sortBy,
  onSortChange,
  getRouteUrl,
}: {
  issues: IssueLike[];
  isLoading?: boolean;
  sortBy?: 'impactLevel' | 'affectedStudentsCount';
  onSortChange?: (value: 'impactLevel' | 'affectedStudentsCount') => void;
  getRouteUrl?: (id: string) => string;
}) {
  const impactfulIssues = issues
    .filter((i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED' && (i.affectedStudentsCount ?? 0) > 0)
    .slice(0, 5);

  return (
    <Card className="py-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-foreground">High Impact Issues</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">Open issues affecting student groups</p>
        </div>
        {sortBy && onSortChange && (
          <Select
            value={sortBy}
            onValueChange={(value) =>
              onSortChange((value as 'impactLevel' | 'affectedStudentsCount') ?? 'affectedStudentsCount')
            }
          >
            <SelectTrigger className="h-8 w-[152px] text-xs" aria-label="Sort impact by">
              <SelectValue placeholder="Sort impact by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="affectedStudentsCount">Most affected</SelectItem>
              <SelectItem value="impactLevel">Impact level</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="divide-y divide-border/60">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <div className="h-8 w-8 shrink-0 rounded-lg bg-secondary animate-pulse" />
                <div className="min-w-0 flex-1 space-y-2 py-1">
                  <div className="h-4 w-3/4 rounded bg-secondary animate-pulse" />
                  <div className="h-3 w-1/2 rounded bg-secondary animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : impactfulIssues.length === 0 ? (
          <div className="p-5">
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-secondary/20 py-7 text-center">
              <Users className="h-5 w-5 text-muted-foreground" />
              <p className="mt-2 text-[12px] font-semibold text-foreground">No high impact issues</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                No active reports currently impact multiple students
              </p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {impactfulIssues.map((issue) => {
              const style = IMPACT_LEVEL_STYLES[issue.impactLevel ?? 'LOW'];
              const href = getRouteUrl ? getRouteUrl(issue.id) : `/admin/issues/${issue.id}`;

              return (
                <Link
                  key={issue.id}
                  href={href}
                  className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[var(--surface-mint)]/35"
                >
                  <CategoryIconBadge category={issue.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">
                      {issue.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                      <span className={`font-semibold tabular-nums ${style?.text ?? 'text-muted-foreground'}`}>
                        {issue.affectedStudentsCount} affected
                      </span>
                      <span className="text-muted-foreground/40">•</span>
                      <span className="text-muted-foreground">{issue.location}</span>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                    {formatRelativeTime(issue.createdAt)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
