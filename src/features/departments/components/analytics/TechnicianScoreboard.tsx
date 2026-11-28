import { Star } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AnalyticsData } from '../../types';

type TechnicianScoreboardProps = {
  data: AnalyticsData;
  isManager: boolean;
};

export function TechnicianScoreboard({ data, isManager }: TechnicianScoreboardProps) {
  if (!isManager || !data.scoreboard || data.scoreboard.length === 0) {
    return null;
  }

  return (
    <Card className="border-border bg-card overflow-hidden">
      <CardHeader>
        <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
          <span className="p-1 bg-amber-500/10 rounded-lg text-amber-600 dark:text-amber-400">
            <Star className="h-4 w-4" />
          </span>
          Technician Performance Scoreboard
        </CardTitle>
        <CardDescription className="text-[12px]">
          Overall rating average and resolution counts for department technicians.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-border bg-[var(--surface-mint)]/45 text-secondary-foreground font-semibold">
                <th className="py-2.5 pl-3 pr-4 font-bold uppercase text-[11px] tracking-wider">Technician</th>
                <th className="py-2.5 px-4 font-bold uppercase text-[11px] tracking-wider text-center">Resolved Issues</th>
                <th className="py-2.5 px-4 font-bold uppercase text-[11px] tracking-wider text-center">First-Time Fix</th>
                <th className="py-2.5 pl-4 pr-3 font-bold uppercase text-[11px] tracking-wider text-right">Satisfaction Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.scoreboard.map((tech) => (
                <tr key={tech.id} className="hover:bg-[var(--surface-mint)]/25 transition-colors">
                  <td className="py-3.5 pl-3 pr-4 font-semibold text-foreground">{tech.name}</td>
                  <td className="py-3.5 px-4 font-bold text-foreground text-center">
                    <span className="inline-flex items-center justify-center bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)] px-2.5 py-0.5 rounded-full text-[12px] font-bold">
                      {tech.resolvedCount}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center tabular-nums">
                    {tech.firstTimeFixRate !== undefined && tech.firstTimeFixRate !== null ? (
                      <div className="inline-flex items-center gap-1.5">
                        <span className="font-semibold text-foreground">{tech.firstTimeFixRate}%</span>
                        {(tech.disputedCount ?? 0) > 0 && (
                          <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10.5px] font-semibold text-rose-700 dark:text-rose-300">
                            {tech.disputedCount} disputed
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-[12px]">—</span>
                    )}
                  </td>
                  <td className="py-3.5 pl-4 pr-3 text-right">
                    {tech.averageRating !== null ? (
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <span className="font-bold text-foreground">{tech.averageRating.toFixed(1)}</span>
                        <div className="flex gap-0.5 text-amber-500 dark:text-amber-400">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className="h-3.5 w-3.5"
                              fill={tech.averageRating! >= star ? 'currentColor' : 'none'}
                            />
                          ))}
                        </div>
                        <span className="text-muted-foreground text-[11px] ml-1">
                          ({tech.ratingsCount} reviews)
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground italic text-[12px]">No reviews yet</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
