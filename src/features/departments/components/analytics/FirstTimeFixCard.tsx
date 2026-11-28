import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import type { FirstTimeFixMetrics } from '@/features/departments/utils/first-time-fix';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';

export function FirstTimeFixCard({
  metrics,
}: {
  metrics?: FirstTimeFixMetrics | null;
}) {
  const ftfRate = metrics?.firstTimeFixRate ?? null;
  const verifiedFirstTry = metrics?.verifiedFirstTryCount ?? 0;
  const disputedCount = metrics?.disputedIssuesCount ?? 0;
  const totalDisputes = metrics?.totalDisputeEvents ?? 0;
  const currentlyReopened = metrics?.currentlyReopenedCount ?? 0;
  const evaluated = metrics?.evaluatedCount ?? 0;
  const recentDisputed = metrics?.recentDisputed ?? [];

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
              <span className="rounded-lg bg-[var(--surface-mint)] p-1 text-primary dark:bg-primary/15 dark:text-[#7FE0C7]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              First-Time-Fix Rate &amp; Disputed Verifications
            </CardTitle>
            <CardDescription className="mt-1 text-[12px]">
              Tracks fixes verified cleanly on the first attempt vs reopened from Verification → In Progress
            </CardDescription>
          </div>

          <div className="text-right">
            <span className="text-2xl font-black tabular-nums text-foreground">
              {ftfRate !== null ? `${ftfRate}%` : '—'}
            </span>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {evaluated > 0
                ? `${verifiedFirstTry}/${evaluated} verified 1st try`
                : 'No evaluated verifications yet'}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Progress Bar */}
        {evaluated > 0 && (
          <div className="space-y-1.5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-rose-500/20">
              <div
                className="h-full rounded-full bg-primary transition-all dark:bg-[#1CA88A]"
                style={{ width: `${ftfRate ?? 0}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[12px]">
              <div className="rounded-xl border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/50 px-3 py-2">
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <CheckCircle2 className="h-3 w-3 text-primary dark:text-[#7FE0C7]" aria-hidden="true" />
                  1st-Try Verified
                </span>
                <span className="mt-0.5 block text-lg font-bold tabular-nums text-foreground">
                  {verifiedFirstTry}
                </span>
              </div>
              <div className="rounded-xl border border-border bg-secondary/25 px-3 py-2">
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <RotateCcw className="h-3 w-3 text-rose-600" aria-hidden="true" />
                  Disputed Fixes
                </span>
                <span className="mt-0.5 block text-lg font-bold tabular-nums text-foreground">
                  {disputedCount}
                  {totalDisputes > disputedCount && (
                    <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                      ({totalDisputes} events)
                    </span>
                  )}
                </span>
              </div>
              <div className="rounded-xl border border-border bg-secondary/25 px-3 py-2">
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <AlertCircle className="h-3 w-3 text-amber-600" aria-hidden="true" />
                  Open Reopened
                </span>
                <span className="mt-0.5 block text-lg font-bold tabular-nums text-foreground">
                  {currentlyReopened}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Recently Disputed / Reopened Tickets */}
        {recentDisputed.length > 0 ? (
          <div className="space-y-2 border-t border-border/60 pt-3">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">
              Disputed / Reopened Fixes
            </h3>
            <div className="divide-y divide-border/60 rounded-lg border border-border bg-background">
              {recentDisputed.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/department/issues/${item.id}`}
                        className="truncate text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
                      >
                        {item.title}
                      </Link>
                      <StatusBadge status={item.status} className="px-1.5 py-0 text-[10px]" />
                      {item.disputeCount > 1 && (
                        <span className="rounded bg-rose-500/15 px-1.5 py-0.2 text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                          Reopened ×{item.disputeCount}
                        </span>
                      )}
                    </div>
                    <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {item.location}
                      </span>
                      <span>· Lead: {item.technicianName || 'Unassigned'}</span>
                      <span>· {formatRelativeTime(item.updatedAt)}</span>
                    </p>
                    {item.lastDisputeReason && (
                      <p className="text-[11.5px] text-rose-700 dark:text-rose-300">
                        Student note: &ldquo;{item.lastDisputeReason}&rdquo;
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/department/issues/${item.id}`}
                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                  >
                    Inspect
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-[12.5px] text-muted-foreground">
            {evaluated > 0
              ? 'Zero fixes have been rejected or reopened after verification.'
              : 'First-time-fix metrics will populate as tickets complete student verification.'}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
