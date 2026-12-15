'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  History,
  Loader2,
  MapPin,
  QrCode,
  ThumbsUp,
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import type { IssueStatus } from '@/lib/design-system';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import type { QrScanContext } from '@/features/issues/utils/qr-location';
import type { LocationHistoryResponse } from '@/features/issues/hooks/useCreateIssue';

interface ScannedLocationBannerProps {
  qrContext: QrScanContext | null;
  history?: LocationHistoryResponse;
  isLoading?: boolean;
  supportingId?: string | null;
  onSupportIssue: (issueId: string) => void;
  onEditLocation: () => void;
}

export function ScannedLocationBanner({
  qrContext,
  history,
  isLoading = false,
  supportingId = null,
  onSupportIssue,
  onEditLocation,
}: ScannedLocationBannerProps) {
  if (!qrContext) return null;

  const openIssues = history?.openIssues ?? [];
  const recentResolved = history?.recentResolved ?? [];
  const totalResolved = history?.totalResolvedAtLocation ?? 0;

  return (
    <Card className="border-primary/30 bg-primary/[0.03] py-0 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 px-5 py-3.5">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <QrCode className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13.5px] font-semibold text-foreground">
                QR Location Pre-Filled
              </span>
              {qrContext.assetId && (
                <span className="rounded border border-primary/25 bg-background px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-primary">
                  {qrContext.assetId}
                </span>
              )}
              <span className="rounded bg-secondary px-1.5 py-0.5 text-[10.5px] font-semibold text-foreground">
                {qrContext.category.replaceAll('_', ' ')}
              </span>
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
              <MapPin className="h-3 w-3 text-primary" />
              <span className="font-medium text-foreground/90">{qrContext.location}</span>
              {qrContext.latitude && qrContext.longitude && (
                <span className="text-emerald-700 dark:text-emerald-400">· GPS pin captured</span>
              )}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onEditLocation}
          className="h-7 text-[12px] text-primary"
        >
          Adjust location
        </Button>
      </div>

      <CardContent className="space-y-3 p-4">
        {isLoading ? (
          <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Checking open tickets and repair history for this location...
          </div>
        ) : (
          <>
            {openIssues.length > 0 ? (
              <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="text-[12.5px] font-semibold text-foreground">
                      {openIssues.length} open ticket{openIssues.length > 1 ? 's' : ''} already active here
                    </p>
                    <p className="text-[11.5px] text-muted-foreground">
                      If your issue matches one below, click Support Existing instead of filing a duplicate.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {openIssues.slice(0, 3).map((issue) => {
                    const isSupporting = supportingId === issue.id;
                    return (
                      <div
                        key={issue.id}
                        className="flex flex-col gap-2 rounded-md border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/student/issues/${issue.id}`}
                              className="truncate text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
                            >
                              {issue.title}
                            </Link>
                            <StatusBadge status={issue.status as IssueStatus} />
                          </div>
                          <p className="text-[11.5px] text-muted-foreground">
                            {issue.supportVotesCount} vote{issue.supportVotesCount === 1 ? '' : 's'} ·{' '}
                            {issue.affectedStudentsCount} affected ·{' '}
                            {formatRelativeTime(issue.createdAt)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={Boolean(supportingId) || Boolean(issue.hasUpvoted)}
                            onClick={() => onSupportIssue(issue.id)}
                            className="h-7 gap-1 px-2.5 text-[11.5px]"
                          >
                            {isSupporting ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <ThumbsUp className="h-3 w-3" />
                            )}
                            {issue.hasUpvoted ? 'Supported' : 'Support (+1)'}
                          </Button>
                          <Link
                            href={`/student/issues/${issue.id}`}
                            className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-muted-foreground hover:text-primary"
                          >
                            View
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-[12px] font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                No duplicate open tickets reported for this location right now.
              </p>
            )}

            {recentResolved.length > 0 && (
              <div className="space-y-1.5 border-t border-border/60 pt-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <History className="h-3 w-3" />
                  Asset Repair History ({totalResolved} past fix{totalResolved === 1 ? '' : 'es'})
                </p>
                <ul className="space-y-1">
                  {recentResolved.slice(0, 2).map((fix) => (
                    <li
                      key={fix.id}
                      className="space-y-0.5 text-[12px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/student/issues/${fix.id}`}
                          className="truncate text-foreground/85 hover:text-primary hover:underline"
                        >
                          {fix.title}
                        </Link>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          Fixed {formatRelativeTime(fix.updatedAt)}
                        </span>
                      </div>
                      {fix.diagnosticSummary && (fix.diagnosticSummary.actionTaken || fix.diagnosticSummary.rootCause) && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          Last fix: {fix.diagnosticSummary.actionTaken || fix.diagnosticSummary.rootCause}
                          {fix.diagnosticSummary.partsUsed ? ` (${fix.diagnosticSummary.partsUsed})` : ''}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
