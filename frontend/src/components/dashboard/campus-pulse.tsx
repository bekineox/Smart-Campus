'use client';

import Link from 'next/link';
import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getTrendingIssues,
  ISSUE_CATEGORY_EMOJI,
  IMPACT_LEVEL_STYLES,
  type IssueLike,
} from '@/lib/design-system';
import type { ImpactLevel } from '@smart-campus/shared';
import { StatusBadge } from '@/components/ui/status-badge';

type CampusPulseProps = {
  issues: IssueLike[];
  limit?: number;
};

export function CampusPulse({ issues, limit = 5 }: CampusPulseProps) {
  const trending = getTrendingIssues(issues, limit);

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-card" aria-labelledby="campus-pulse-heading">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            Campus Pulse
          </p>
          <h2 id="campus-pulse-heading" className="text-[18px] font-bold text-foreground">
            Top Active Issues
          </h2>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
          <TrendingUp className="h-4 w-4 text-primary" aria-hidden="true" />
        </div>
      </div>

      {trending.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-muted-foreground">
          No active campus issues right now.
        </p>
      ) : (
        <ol className="space-y-3">
          {trending.map((issue, index) => {
            const emoji = ISSUE_CATEGORY_EMOJI[issue.category] ?? '📋';
            const impact = IMPACT_LEVEL_STYLES[(issue.impactLevel ?? 'LOW') as ImpactLevel];

            return (
              <li key={issue.id}>
                <Link
                  href={`/student/issues/${issue.id}`}
                  className="flex items-start gap-3 rounded-lg border border-transparent p-3 transition-colors hover:border-border hover:bg-secondary/50"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[13px] font-bold text-primary">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-base" aria-hidden="true">{emoji}</span>
                      <p className="truncate text-[14px] font-semibold text-foreground">{issue.title}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                          impact.bg,
                          impact.text,
                          impact.border
                        )}
                      >
                        {impact.label}
                      </span>
                      <StatusBadge status={issue.status} />
                      {(issue.affectedStudentsCount ?? 0) > 0 && (
                        <span className="text-[11px] font-medium text-secondary-foreground">
                          🙋 {issue.affectedStudentsCount} affected
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-4 border-t border-border pt-3 text-[11px] text-muted-foreground">
        Ranked by impact level, affected students, support votes, and recent activity.
      </p>
    </section>
  );
}
