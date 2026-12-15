import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyticsData } from '../../types';

type OperationalAdvisoryProps = {
  data: AnalyticsData;
  hasIssues: boolean;
  scope?: 'department' | 'personal';
};

export function OperationalAdvisory({ data, hasIssues, scope }: OperationalAdvisoryProps) {
  const isPersonal = (scope ?? data.scope ?? 'department') === 'personal';

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-base font-bold text-foreground">
          {isPersonal ? 'Workload Advisory' : 'Operational Advisory'}
        </CardTitle>
        <CardDescription className="text-[12px]">
          {isPersonal
            ? 'Calculated insights based on your assigned and assisted queue metrics.'
            : 'Calculated insights and recommendation notes based on department queue metrics.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!hasIssues ? (
          <p className="text-[13px] text-muted-foreground">
            {isPersonal
              ? 'No tickets have been assigned to you yet. Metrics will populate once you claim or receive tasks.'
              : 'No issues recorded for this department yet. Metrics will start calculating once reports are assigned.'}
          </p>
        ) : (
          <div className="space-y-3.5">
            {/* Insight 1: Queue Backlog */}
            <div className="rounded-xl border border-border/70 bg-secondary/25 p-3.5 space-y-1">
              <h4 className="text-[13px] font-bold text-foreground">
                {isPersonal ? 'Personal Workload Advice' : 'Queue Density Advice'}
              </h4>
              <p className="text-[12px] text-muted-foreground leading-normal">
                {data.openIssues > 10
                  ? isPersonal
                    ? 'Your active workload is high. Coordinate with your manager or hand off lower-priority tasks if SLA targets are at risk.'
                    : 'Backlog density is high. Consider delegating pending tasks to extra staff members to prevent delays.'
                  : isPersonal
                    ? 'Your active workload is within normal limits.'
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
                    ? isPersonal
                      ? `0 tasks overdue, but ${data.dueSoonIssues} task(s) are due soon—prioritize them in your queue or flag a blocker if parts/access are needed.`
                      : `0 tasks overdue, but ${data.dueSoonIssues} task(s) are due soon—reassign or add helper crew from the dashboard rescue queue.`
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
