import { Star } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyticsData } from '../../types';

type StudentSatisfactionCardProps = {
  data: AnalyticsData;
  scope?: 'department' | 'personal';
};

export function StudentSatisfactionCard({ data, scope }: StudentSatisfactionCardProps) {
  const isPersonal = (scope ?? data.scope ?? 'department') === 'personal';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Satisfaction Breakdown</CardTitle>
        <CardDescription className="text-[12px]">
          {isPersonal
            ? 'Student-submitted feedback reviews on your verified resolutions.'
            : 'Student-submitted feedback reviews for department-verified resolutions.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {data.ratingsCount === 0 ? (
          <div className="architectural-grid flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-10 text-center text-muted-foreground">
            <Star className="mb-2 h-6 w-6 text-muted-foreground/40" />
            <p className="text-[13px] font-semibold text-foreground">No Satisfaction Ratings Yet</p>
            <p className="mt-0.5 max-w-[280px] text-[12px] text-muted-foreground">
              Ratings appear here after students verify resolved issues.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-foreground">Satisfaction Score</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--accent-signal-foreground)]">
                  {data.studentSatisfaction}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--accent-signal)] to-emerald-600 dark:to-emerald-400 transition-all duration-500"
                  style={{ width: `${data.studentSatisfaction}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-3.5">
              <div className="space-y-0.5">
                <div className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                  {data.averageRating.toFixed(1)} <span className="text-sm font-normal text-muted-foreground">/ 5.0</span>
                </div>
                <p className="font-mono text-[11px] text-muted-foreground">
                  Based on {data.ratingsCount} verified reviews
                </p>
              </div>
              <div className="flex gap-0.5 text-amber-500 dark:text-amber-400">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="h-4 w-4"
                    fill={data.averageRating >= star ? 'currentColor' : 'none'}
                  />
                ))}
              </div>
            </div>

            <p className="text-[12px] leading-relaxed text-muted-foreground">
              Student satisfaction is compiled dynamically from student feedback upon resolution verification. Ratings reflect staff responsiveness, repair quality, and communication transparency.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
