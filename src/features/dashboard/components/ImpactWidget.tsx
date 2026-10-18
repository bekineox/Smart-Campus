import { Users } from 'lucide-react';
import { Card , CardContent} from '@/components/ui/card';
import type { IssueLike } from '@/lib/design-system';
import { ISSUE_CATEGORY_EMOJI, IMPACT_LEVEL_STYLES } from '@/lib/design-system';
import { formatRelativeTime } from '@/lib/utils';

export function ImpactWidget({
  issues,
  isLoading = false,
}: {
  issues: IssueLike[];
  isLoading?: boolean;
}) {
  const impactfulIssues = issues
    .filter((i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED' && (i.affectedStudentsCount ?? 0) > 0)
    .sort((a, b) => (b.affectedStudentsCount ?? 0) - (a.affectedStudentsCount ?? 0))
    .slice(0, 5);

  return (
    <Card>
      <CardContent className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[14px] font-bold text-foreground">High Impact Issues</h2>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-9 w-9 shrink-0 rounded-lg bg-secondary animate-pulse" />
              <div className="min-w-0 flex-1 space-y-2 py-1">
                <div className="h-4 w-3/4 rounded bg-secondary animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-secondary animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : impactfulIssues.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-secondary/30 py-8 text-center">
          <Users className="h-6 w-6 text-muted-foreground" />
          <p className="mt-2 text-[12px] font-semibold text-foreground">No high impact issues</p>
          <p className="mt-1 text-[11px] text-muted-foreground">All major student-affecting issues are resolved</p>
        </div>
      ) : (
        <div className="space-y-3">
          {impactfulIssues.map((issue) => {
            const style = IMPACT_LEVEL_STYLES[issue.impactLevel ?? 'LOW'];
            return (
              <div key={issue.id} className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/80 text-[18px]">
                  {ISSUE_CATEGORY_EMOJI[issue.category] ?? '📌'}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-foreground">{issue.title}</p>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                    <span className={`font-semibold ${style?.text ?? 'text-muted-foreground'}`}>
                      {issue.affectedStudentsCount} students
                    </span>
                    <span className="text-muted-foreground/40">•</span>
                    <span className="truncate text-muted-foreground">{issue.location}</span>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {formatRelativeTime(issue.createdAt)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </CardContent>
    </Card>
  );
}
