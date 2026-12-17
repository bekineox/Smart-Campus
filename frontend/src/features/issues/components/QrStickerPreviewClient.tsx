'use client';

import { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  History,
  Loader2,
  MapPin,
  QrCode,
  Route,
  Wrench,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';
import type { IssueStatus } from '@/lib/design-system';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { parseQrScanParams } from '@/features/issues/utils/qr-location';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';
import type { LocationHistoryResponse } from '@/features/issues/hooks/useCreateIssue';

function QrStickerPreviewInner({ portal }: { portal: 'admin' | 'department' }) {
  const searchParams = useSearchParams();
  const qrContext = useMemo(() => parseQrScanParams(searchParams), [searchParams]);
  const { allCategories, getCategoryLabel } = useIssueCategories();

  const { data: history, isLoading } = useQuery<LocationHistoryResponse>({
    queryKey: [
      'qr-preview-location-history',
      qrContext?.location ?? '',
      qrContext?.assetId ?? '',
      qrContext?.category ?? '',
    ],
    queryFn: async () => {
      if (!qrContext) {
        return { openIssues: [], recentResolved: [], totalResolvedAtLocation: 0 };
      }
      const params = new URLSearchParams();
      if (qrContext.location) params.set('location', qrContext.location);
      if (qrContext.building) params.set('building', qrContext.building);
      if (qrContext.room) params.set('room', qrContext.room);
      if (qrContext.assetId) params.set('assetId', qrContext.assetId);
      if (qrContext.category) params.set('category', qrContext.category);
      if (qrContext.latitude) params.set('lat', qrContext.latitude);
      if (qrContext.longitude) params.set('lng', qrContext.longitude);

      const res = await fetchWithAuth(`/api/issues/location-history?${params.toString()}`);
      if (!res.ok) {
        return { openIssues: [], recentResolved: [], totalResolvedAtLocation: 0 };
      }
      return res.json();
    },
    enabled: Boolean(qrContext?.isPreFilled),
  });

  const basePortalPath = portal === 'admin' ? '/admin' : '/department';
  const categoryInfo = qrContext
    ? allCategories.find((c) => c.value === qrContext.category)
    : undefined;

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar
        title="QR Sticker Test Scan"
        subtitle="Verify pre-filled location data, routing target, and room repair memory"
      />
      <PageContainer size="narrow" className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              {portal === 'admin' ? 'Admin' : 'Department'} QR Verification Mode
            </p>
            <PageHeaderHeading className="mt-1">
              QR Sticker Test Scan Preview
            </PageHeaderHeading>
            <PageHeaderDescription>
              This preview simulates what students see when scanning this room sticker without switching out of your active session.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <ButtonLink
              href={`${basePortalPath}/qr-stickers`}
              variant="outline"
              size="sm"
              className="gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to QR Stickers
            </ButtonLink>
          </PageHeaderActions>
        </PageHeader>

        {!qrContext ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              No QR parameters were detected in the URL. Return to QR Room Stickers and click <strong>Test Scan</strong> on any sticker.
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="border-primary/30 bg-muted/40 py-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 px-5 py-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[15px] font-semibold text-foreground">
                        {qrContext.building || qrContext.location}
                      </h2>
                      {qrContext.assetId && (
                        <span className="rounded border border-primary/30 bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                          {qrContext.assetId}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12.5px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        {qrContext.location}
                      </span>
                      {qrContext.latitude && qrContext.longitude && (
                        <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                          · GPS ({qrContext.latitude}, {qrContext.longitude})
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <CardContent className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Detected Category
                  </p>
                  <p className="mt-1 text-[13.5px] font-semibold text-foreground">
                    {getCategoryLabel(qrContext.category)}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Route className="h-3 w-3 text-primary" aria-hidden="true" />
                    Auto-Route Target
                  </p>
                  <p className="mt-1 text-[13.5px] font-semibold text-foreground">
                    {categoryInfo?.departmentName ?? 'Manual Admin Triage'}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Wrench className="h-3 w-3 text-primary" aria-hidden="true" />
                    Asset Focus
                  </p>
                  <p className="mt-1 truncate text-[13.5px] font-semibold text-foreground">
                    {qrContext.assetLabel || 'General Room Fixture'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Live Room / Asset History */}
            <Card className="py-0">
              <div className="border-b border-border px-5 py-4">
                <h3 className="text-[15px] font-semibold text-foreground">
                  Live Room &amp; Asset Activity
                </h3>
                <p className="text-[12px] text-muted-foreground">
                  Open duplicate candidates and past repair memory surfaced when a student scans this sticker.
                </p>
              </div>
              <CardContent className="space-y-4 p-5">
                {isLoading ? (
                  <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking location tickets and repair history...
                  </div>
                ) : (
                  <>
                    {(history?.openIssues?.length ?? 0) > 0 ? (
                      <div className="space-y-2">
                        <p className="text-[12px] font-semibold text-amber-700 dark:text-amber-300">
                          {history!.openIssues.length} active ticket(s) currently matched to this location
                        </p>
                        <div className="space-y-2">
                          {history!.openIssues.map((issue) => (
                            <Link
                              key={issue.id}
                              href={`${basePortalPath}/issues/${issue.id}`}
                              className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-[var(--surface-hover)]"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="truncate text-[13px] font-semibold text-foreground group-hover:text-primary">
                                    {issue.title}
                                  </span>
                                  <StatusBadge status={issue.status as IssueStatus} />
                                </div>
                                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                                  {issue.supportVotesCount} votes · {issue.affectedStudentsCount} affected · {formatRelativeTime(issue.createdAt)}
                                </p>
                              </div>
                              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="flex items-center gap-1.5 text-[13px] font-medium text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        No duplicate open tickets reported for this location right now.
                      </p>
                    )}

                    {(history?.recentResolved?.length ?? 0) > 0 && (
                      <div className="space-y-2 border-t border-border pt-4">
                        <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                          <History className="h-3.5 w-3.5" aria-hidden="true" />
                          Recent Resolved Fixes ({history!.totalResolvedAtLocation} total)
                        </p>
                        <ul className="space-y-1.5">
                          {history!.recentResolved.map((fix) => (
                            <li key={fix.id}>
                              <Link
                                href={`${basePortalPath}/issues/${fix.id}`}
                                className="flex items-center justify-between rounded-md border border-border/70 bg-secondary/20 px-3 py-2 text-[12.5px] hover:border-primary/40"
                              >
                                <span className="font-medium text-foreground">{fix.title}</span>
                                <span className="text-[11px] text-muted-foreground">
                                  Fixed {formatRelativeTime(fix.updatedAt)}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </PageContainer>
    </div>
  );
}

export function QrStickerPreviewClient({ portal }: { portal: 'admin' | 'department' }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <QrStickerPreviewInner portal={portal} />
    </Suspense>
  );
}
