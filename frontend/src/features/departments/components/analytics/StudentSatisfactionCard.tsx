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
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-base font-bold text-foreground">Student Satisfaction Breakdown</CardTitle>
        <CardDescription className="text-[12px]">
          {isPersonal
            ? 'Student-submitted feedback reviews on your verified resolutions.'
            : 'Student-submitted feedback reviews for department-verified resolutions.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {data.ratingsCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
            <Star className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-[13px] font-semibold">No Satisfaction Ratings Yet</p>
            <p className="text-[12px] text-muted-foreground max-w-[280px] mt-0.5">
              Ratings appear here after students verify resolved issues.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* satisfaction percentage bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-foreground">Satisfaction Score</span>
                <span className="font-black text-primary">{data.studentSatisfaction}%</span>
              </div>
              <div className="w-full bg-[var(--surface-mint)]/70 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-primary to-teal-600 dark:to-[#7FE0C7] h-full rounded-full transition-all duration-500"
                  style={{ width: `${data.studentSatisfaction}%` }}
                />
              </div>
            </div>

            {/* star visualization */}
            <div className="p-4 rounded-xl bg-[var(--surface-mint)]/65 border border-[var(--surface-mint-border)]/50 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="text-2xl font-black text-foreground">{data.averageRating.toFixed(1)} / 5.0</div>
                <p className="text-[11px] text-muted-foreground">Based on {data.ratingsCount} verified reviews</p>
              </div>
              <div className="flex gap-0.5 text-amber-500 dark:text-amber-400">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="h-5 w-5"
                    fill={data.averageRating >= star ? 'currentColor' : 'none'}
                  />
                ))}
              </div>
            </div>

            <div className="pt-2 text-[12px] text-muted-foreground leading-relaxed">
              Student satisfaction is compiled dynamically from student feedback upon resolution verification. Ratings reflect staff responsiveness, repair quality, and communication transparency.
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
