'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, History, Wrench } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';
import type { DiagnosticSummary } from '@/features/issues/utils/canned-updates';

interface RoomHistoryResponse {
  recentResolved: Array<{
    id: string;
    title: string;
    category: string;
    location: string;
    updatedAt: string;
    diagnosticSummary?: DiagnosticSummary;
  }>;
  totalResolvedAtLocation: number;
}

export function RoomRepairMemoryCard({
  issueId,
  location,
  detailBasePath = '/department/issues',
  enabled = true,
}: {
  issueId: string;
  location: string;
  detailBasePath?: string;
  enabled?: boolean;
}) {
  const { data } = useQuery<RoomHistoryResponse>({
    queryKey: ['room-repair-memory', issueId, location],
    queryFn: async () => {
      const params = new URLSearchParams({
        location,
        excludeIssueId: issueId,
      });
      const res = await fetchWithAuth(`/api/issues/location-history?${params.toString()}`);
      if (!res.ok) {
        return { recentResolved: [], totalResolvedAtLocation: 0 };
      }
      return res.json();
    },
    enabled: Boolean(enabled && issueId && location.trim().length > 0),
  });

  const resolved = data?.recentResolved ?? [];
  if (resolved.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Room repair history"
      className="rounded-lg border border-border bg-card p-5 shadow-xs space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-foreground">
          <History className="h-4 w-4 text-primary" aria-hidden="true" />
          Past Room Repair Memory
        </h2>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
          {data?.totalResolvedAtLocation ?? resolved.length} past fix
          {(data?.totalResolvedAtLocation ?? resolved.length) === 1 ? '' : 'es'}
        </span>
      </div>

      <div className="divide-y divide-border/60">
        {resolved.slice(0, 3).map((fix) => (
          <div key={fix.id} className="space-y-1.5 py-2.5 first:pt-0 last:pb-0">
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`${detailBasePath}/${fix.id}`}
                className="truncate text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
              >
                {fix.title}
              </Link>
              <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                Fixed {formatRelativeTime(fix.updatedAt)}
              </span>
            </div>

            {fix.diagnosticSummary ? (
              <div className="rounded-md border border-border/70 bg-secondary/25 px-3 py-2 text-[12px] space-y-0.5">
                {fix.diagnosticSummary.rootCause && (
                  <p className="text-foreground/90">
                    <span className="font-semibold text-foreground">Root Cause:</span>{' '}
                    {fix.diagnosticSummary.rootCause}
                  </p>
                )}
                {fix.diagnosticSummary.actionTaken && (
                  <p className="text-foreground/90">
                    <span className="font-semibold text-foreground">Fix:</span>{' '}
                    {fix.diagnosticSummary.actionTaken}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-muted-foreground">
                  {fix.diagnosticSummary.partsUsed && (
                    <span className="inline-flex items-center gap-1">
                      <Wrench className="h-3 w-3" aria-hidden="true" />
                      Parts: {fix.diagnosticSummary.partsUsed}
                    </span>
                  )}
                  {fix.diagnosticSummary.safetyTested && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Safety Tested
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-[11.5px] text-muted-foreground">
                Resolved at {fix.location}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
