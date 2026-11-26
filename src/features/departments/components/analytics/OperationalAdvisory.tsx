import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyticsData } from '../../types';

type OperationalAdvisoryProps = {
  data: AnalyticsData;
  hasIssues: boolean;
};

export function OperationalAdvisory({ data, hasIssues }: OperationalAdvisoryProps) {
  return (
    <Card className="shadow-sm border-border bg-card">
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
            <div className="p-3 bg-secondary/30 rounded-lg space-y-1">
              <h4 className="text-[13px] font-bold text-foreground">Queue Density Advice</h4>
              <p className="text-[12px] text-muted-foreground leading-normal">
                {data.openIssues > 10
                  ? 'Backlog density is high. Consider delegating pending tasks to extra staff members to prevent delays.'
                  : 'Open queue size is within normal limits. Staff workflows are operating efficiently.'}
              </p>
            </div>

            {/* Insight 2: Overdue Rate */}
            <div className="p-3 bg-secondary/30 rounded-lg space-y-1">
              <h4 className="text-[13px] font-bold text-foreground">Overdue Task Warning</h4>
              <p className="text-[12px] text-muted-foreground leading-normal">
                {data.overdueIssues > 0
                  ? `There are ${data.overdueIssues} tasks currently overdue. Prioritize items stuck in progress for over 7 days.`
                  : 'No active tasks are currently marked as overdue. Excellent response discipline!'}
              </p>
            </div>

            {/* Insight 3: Resolution Speed */}
            <div className="p-3 bg-secondary/30 rounded-lg space-y-1">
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
