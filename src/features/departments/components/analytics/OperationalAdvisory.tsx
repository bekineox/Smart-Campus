import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyticsData } from '../../types';

type OperationalAdvisoryProps = {
  data: AnalyticsData;
  hasIssues: boolean;
};

export function OperationalAdvisory({ data, hasIssues }: OperationalAdvisoryProps) {
  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-base font-bold text-foreground">Operational Advisory</CardTitle>
        <CardDescription className="text-[12px]">
          Calculated insights and recommendation notes based on queue metrics.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!hasIssues ? (
          <p className="text-[13px] text-muted-foreground">
            No issues recorded for this department yet. Metrics will start calculating once reports are assigned.
          </p>
        ) : (
          <div className="space-y-3.5">
            {/* Insight 1: Queue Backlog */}
            <div className="rounded-xl border border-border/70 bg-secondary/25 p-3.5 space-y-1">
              <h4 className="text-[13px] font-bold text-foreground">Queue Density Advice</h4>
              <p className="text-[12px] text-muted-foreground leading-normal">
                {data.openIssues > 10
                  ? 'Backlog density is high. Consider delegating pending tasks to extra staff members to prevent delays.'
                  : 'Open queue size is within normal limits. Staff workflows are operating efficiently.'}
              </p>
            </div>

            {/* Insight 2: SLA & Overdue Risk */}
            <div className="rounded-xl border border-border/70 bg-secondary/25 p-3.5 space-y-1">
              <h4 className="text-[13px] font-bold text-foreground">SLA Breach &amp; Due-Soon Radar</h4>
              <p className="text-[12px] text-muted-foreground leading-normal">
                {data.overdueIssues > 0
                  ? `${data.overdueIssues} task(s) are already overdue${(data.dueSoonIssues ?? 0) > 0 ? ` and ${data.dueSoonIssues} more are in the final 25% due-soon window` : ''}.`
                  : (data.dueSoonIssues ?? 0) > 0
                    ? `0 tasks overdue, but ${data.dueSoonIssues} task(s) are due soon—reassign or add helper crew from the dashboard rescue queue.`
                    : 'No active tasks are overdue or approaching SLA breach. Excellent response discipline!'}
              </p>
            </div>

            {/* Insight 3: First-Time Fix Quality */}
            <div className="rounded-xl border border-border/70 bg-secondary/25 p-3.5 space-y-1">
              <h4 className="text-[13px] font-bold text-foreground">First-Time-Fix Quality</h4>
              <p className="text-[12px] text-muted-foreground leading-normal">
                {data.firstTimeFix && data.firstTimeFix.evaluatedCount > 0
                  ? `${data.firstTimeFix.firstTimeFixRate}% of fixes passed student verification on the first try (${data.firstTimeFix.disputedIssuesCount} disputed).`
                  : 'First-time-fix quality tracking will populate as student verifications complete.'}
              </p>
            </div>

            {/* Insight 3: Resolution Speed */}
            <div className="rounded-xl border border-border/70 bg-secondary/25 p-3.5 space-y-1">
              <h4 className="text-[13px] font-bold text-foreground">Resolution Speed Index</h4>
              <p className="text-[12px] text-muted-foreground leading-normal">
                {data.averageResolutionTimeMs > 5 * 24 * 60 * 60 * 1000
                  ? 'Average resolution time exceeds 5 days. Inspect resource constraints or supply chain delays.'
                  : 'Resolution velocity is strong. Average turnaround time matches platform benchmarks.'}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
