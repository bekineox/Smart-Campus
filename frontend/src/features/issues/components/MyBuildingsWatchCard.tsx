'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Hand,
  Loader2,
  MapPin,
  Pin,
  Settings2,
  Star,
  Wrench,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { readApiErrorMessage } from '@/lib/api-error';
import { cn, formatRelativeTime } from '@/lib/utils';
import { InlineErrorAlert } from '@/components/ui/feedback/error-state';
import type {
  BuildingWatchEntry,
  StudentBuildingWatchResponse,
} from '@/features/issues/utils/building-watch';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';
import { SavedCampusZonesPicker } from '@/features/issues/components/SavedCampusZonesPicker';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface MyBuildingsWatchCardProps {
  compact?: boolean;
  activeBuildingFilter?: string;
  onSelectBuildingFilter?: (zone: string) => void;
}

function formatDueDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Scheduled';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function MyBuildingsWatchCard({
  compact = false,
  activeBuildingFilter,
  onSelectBuildingFilter,
}: MyBuildingsWatchCardProps) {
  const queryClient = useQueryClient();
  const [isEditingZones, setIsEditingZones] = useState(false);
  const [selectedZoneTab, setSelectedZoneTab] = useState<string | null>(null);
  const [pendingAffectedId, setPendingAffectedId] = useState<string | null>(null);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<StudentBuildingWatchResponse>({
    queryKey: ['student-building-watch'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/student/building-watch');
      if (!res.ok) {
        throw new Error(await readApiErrorMessage(res, 'Failed to load building watch'));
      }
      return res.json();
    },
  });

  const saveZonesMutation = useMutation({
    mutationFn: async (savedZones: string[]) => {
      const res = await fetchWithAuth('/api/student/building-watch', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ savedZones }),
      });
      if (!res.ok) {
        throw new Error(await readApiErrorMessage(res, 'Failed to update saved buildings'));
      }
      return res.json() as Promise<StudentBuildingWatchResponse>;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['student-building-watch'], updated);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });

  const toggleAffectedMutation = useMutation({
    mutationFn: async ({
      issueId,
      currentlyAffected,
      building,
      floor,
    }: {
      issueId: string;
      currentlyAffected: boolean;
      building: string;
      floor?: string | null;
    }) => {
      setPendingAffectedId(issueId);
      const res = await fetchWithAuth(`/api/issues/${issueId}/affected`, {
        method: currentlyAffected ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: currentlyAffected
          ? undefined
          : JSON.stringify({
              building,
              ...(floor ? { floor } : {}),
            }),
      });
      if (!res.ok) {
        throw new Error(await readApiErrorMessage(res, 'Failed to update affected status'));
      }
      return res.json();
    },
    onSettled: () => setPendingAffectedId(null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-building-watch'] });
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const savedZones = data?.savedZones ?? [];
  const availableZones = data?.availableZones ?? [];
  const buildings = data?.buildings ?? [];
  const highlightedAdvisories = data?.highlightedAdvisories ?? [];

  const activeEntry: BuildingWatchEntry | null =
    buildings.find((b) => b.zone === selectedZoneTab) ?? buildings[0] ?? null;

  return (
    <Card className="border-primary/20 py-0 shadow-xs" aria-label="My Buildings Today">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
              My Buildings Today
            </h2>
            {!isLoading && savedZones.length > 0 && (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
                {savedZones.length}/3 pinned
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Live faults, active repair blockers, preventive checkups, and verified fixes for your saved campus zones
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedZones.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditingZones((prev) => !prev)}
              className="h-8 gap-1.5 text-[12px]"
            >
              <Settings2 className="h-3.5 w-3.5" />
              {isEditingZones ? 'Done' : 'Edit Buildings'}
            </Button>
          )}
          <Link
            href="/student/profile"
            className="text-[12px] font-medium text-primary hover:underline"
          >
            Preferences
          </Link>
        </div>
      </div>

      <CardContent className="space-y-4 p-4 sm:p-5">
        {isLoading ? (
          <div className="space-y-3">
            <div className="h-20 animate-pulse rounded-lg bg-secondary/50" />
            <div className="h-24 animate-pulse rounded-lg bg-secondary/40" />
          </div>
        ) : isError && !data ? (
          <InlineErrorAlert
            message={
              error instanceof Error
                ? error.message
                : 'Unable to load your pinned buildings right now.'
            }
            onRetry={() => void refetch()}
          />
        ) : savedZones.length === 0 || isEditingZones ? (
          <div className="space-y-3 rounded-lg border border-dashed border-primary/30 bg-primary/[0.02] p-4">
            <div className="flex items-start gap-2.5">
              <Pin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-[13.5px] font-semibold text-foreground">
                  {savedZones.length === 0
                    ? 'Pin 1–3 buildings you live or study in'
                    : 'Manage your pinned campus buildings'}
                </p>
                <p className="text-[12px] text-muted-foreground">
                  See instantly whether your dorm, lab, or library already has an active repair or scheduled outage.
                </p>
              </div>
            </div>

            <SavedCampusZonesPicker
              savedZones={savedZones}
              availableZones={availableZones}
              isSaving={saveZonesMutation.isPending}
              onChangeZones={(nextZones) => saveZonesMutation.mutate(nextZones)}
            />

            <InlineErrorAlert
              message={
                saveZonesMutation.isError
                  ? saveZonesMutation.error instanceof Error
                    ? saveZonesMutation.error.message
                    : 'Failed to save building selection.'
                  : null
              }
              onDismiss={() => saveZonesMutation.reset()}
            />
          </div>
        ) : null}

        {!isLoading && isError && data && (
          <InlineErrorAlert
            message={
              error instanceof Error
                ? error.message
                : 'Could not refresh building watch data.'
            }
            onRetry={() => void refetch()}
          />
        )}

        {/* Highlighted Campus Advisories relevant to saved buildings */}
        {!isLoading && highlightedAdvisories.length > 0 && (
          <div className="space-y-2" role="region" aria-label="Building advisories">
            {highlightedAdvisories.map((adv) => (
              <div
                key={adv.id}
                className={cn(
                  'flex flex-wrap items-start justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-[12px]',
                  adv.severity === 'EMERGENCY'
                    ? 'border-rose-500/35 bg-rose-500/10 text-rose-900 dark:text-rose-100'
                    : adv.severity === 'MAINTENANCE'
                      ? 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-100'
                      : 'border-[var(--surface-mint-border)]/70 bg-[var(--surface-mint)]/60 text-[#0F3D36] dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-[#CFF5EA]'
                )}
              >
                <div className="flex items-start gap-2">
                  {adv.severity === 'EMERGENCY' ? (
                    <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Wrench className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold">{adv.title}</span>
                      {adv.matchedZones.map((mz) => (
                        <span
                          key={mz}
                          className="rounded bg-background/70 px-1.5 py-0.2 text-[10px] font-semibold text-foreground"
                        >
                          {mz}
                        </span>
                      ))}
                    </div>
                    <p className="mt-0.5 opacity-90">{adv.message}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Saved Building Selector Pills */}
        {!isLoading && buildings.length > 0 && (
          <>
            <div
              className="flex flex-wrap items-center gap-2"
              role="tablist"
              aria-label="Pinned campus buildings"
            >
              {buildings.map((entry) => {
                const isSelected = activeEntry?.zone === entry.zone;
                const isFilteredHere =
                  activeBuildingFilter?.toLowerCase() === entry.zone.toLowerCase();
                return (
                  <div key={entry.zone} className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSelectedZoneTab(entry.zone);
                        if (compact && onSelectBuildingFilter) {
                          onSelectBuildingFilter(entry.zone);
                        }
                      }}
                      className={cn(
                        'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold transition-colors',
                        isSelected || isFilteredHere
                          ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                          : 'border-border bg-background text-foreground hover:bg-secondary/60'
                      )}
                    >
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{entry.zone}</span>
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.2 text-[10.5px] font-bold tabular-nums',
                          isSelected || isFilteredHere
                            ? 'bg-primary-foreground/20 text-primary-foreground'
                            : entry.summary.openCount > 0
                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        )}
                      >
                        {entry.summary.openCount > 0
                          ? `${entry.summary.openCount} open`
                          : 'Clear'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Active Building Detail Panel */}
            {!compact && activeEntry && (
              <div className="space-y-4 rounded-xl border border-border bg-secondary/15 p-4">
                {/* Summary header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="text-[14px] font-bold text-foreground">
                      {activeEntry.zone}
                    </span>
                    {activeEntry.summary.openCount === 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        No open faults reported
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {activeEntry.summary.openCount} active fault
                        {activeEntry.summary.openCount === 1 ? '' : 's'}
                      </span>
                    )}
                    {activeEntry.summary.blockedCount > 0 && (
                      <span className="rounded-md bg-violet-500/10 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:text-violet-300 tabular-nums">
                        {activeEntry.summary.blockedCount} on hold (blocker)
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/student/issues?building=${encodeURIComponent(activeEntry.zone)}`}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                  >
                    Browse all in {activeEntry.zone}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                {/* Open Faults with Blocker Tags + 1-Tap Me Too */}
                {activeEntry.openFaults.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Live Open Faults
                    </h3>
                    <InlineErrorAlert
                      message={
                        toggleAffectedMutation.isError
                          ? toggleAffectedMutation.error instanceof Error
                            ? toggleAffectedMutation.error.message
                            : 'Failed to update affected status.'
                          : null
                      }
                      onDismiss={() => toggleAffectedMutation.reset()}
                    />
                    <div className="divide-y divide-border/60 rounded-lg border border-border bg-card">
                      {activeEntry.openFaults.slice(0, 5).map((fault) => {
                        const isToggling = pendingAffectedId === fault.id;
                        return (
                          <div
                            key={fault.id}
                            className="flex flex-col gap-3 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-2.5">
                              <CategoryIconBadge
                                category={fault.category}
                                size="sm"
                                className="mt-0.5 shrink-0"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <Link
                                  href={`/student/issues/${fault.id}`}
                                  className="block truncate text-[13.5px] font-semibold text-foreground hover:text-primary hover:underline"
                                >
                                  {fault.title}
                                </Link>
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                  <span className="inline-flex items-center gap-1 font-medium text-foreground/85">
                                    <MapPin className="h-3 w-3 text-primary" aria-hidden="true" />
                                    {fault.floorRoomLabel}
                                  </span>
                                  <span>·</span>
                                  <span>{formatRelativeTime(fault.updatedAt)}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                  <StatusBadge status={fault.status} className="px-1.5 py-0 text-[10px]" />
                                  <PriorityBadge priority={fault.priority} className="px-1.5 py-0 text-[10px]" />
                                  {fault.blocker && (
                                    <WorkBlockerBadge
                                      blocker={fault.blocker}
                                      showEta
                                      className="px-1.5 py-0 text-[10px]"
                                    />
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2 pl-10 sm:pl-0">
                              <Button
                                type="button"
                                size="sm"
                                variant={fault.isAffected ? 'default' : 'outline'}
                                disabled={isToggling}
                                aria-pressed={fault.isAffected}
                                onClick={() =>
                                  toggleAffectedMutation.mutate({
                                    issueId: fault.id,
                                    currentlyAffected: fault.isAffected,
                                    building: activeEntry.zone,
                                    floor: fault.floorLabel,
                                  })
                                }
                                className="h-8 gap-1.5 px-2.5 text-[11.5px] font-semibold"
                              >
                                {isToggling ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Hand className="h-3.5 w-3.5" />
                                )}
                                {fault.isAffected
                                  ? `Affected (${fault.affectedStudentsCount})`
                                  : `Me Too (${fault.affectedStudentsCount})`}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Scheduled Preventive Checkups + Recent Verified Fixes */}
                {(activeEntry.preventiveCheckups.length > 0 ||
                  activeEntry.verifiedFixes.length > 0) && (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {activeEntry.preventiveCheckups.length > 0 && (
                      <div className="space-y-1.5 rounded-lg border border-border bg-card p-3">
                        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          <CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          Scheduled Preventive Checkups
                        </h3>
                        <ul className="divide-y divide-border/50 text-[12px]">
                          {activeEntry.preventiveCheckups.slice(0, 3).map((pm) => (
                            <li
                              key={pm.id}
                              className="flex items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0"
                            >
                              <span className="truncate font-medium text-foreground">
                                {pm.title}
                              </span>
                              <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                                Due {formatDueDate(pm.nextDueAt)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {activeEntry.verifiedFixes.length > 0 && (
                      <div className="space-y-1.5 rounded-lg border border-border bg-card p-3">
                        <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          Recent Verified Fixes
                        </h3>
                        <ul className="divide-y divide-border/50 text-[12px]">
                          {activeEntry.verifiedFixes.slice(0, 3).map((fix) => (
                            <li
                              key={fix.id}
                              className="flex items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0"
                            >
                              <Link
                                href={`/student/issues/${fix.id}`}
                                className="truncate font-medium text-foreground hover:text-primary hover:underline"
                              >
                                {fix.title}
                              </Link>
                              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                                {fix.rating ? (
                                  <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400 font-semibold">
                                    <Star className="h-3 w-3 fill-current" />
                                    {fix.rating}
                                  </span>
                                ) : null}
                                {formatRelativeTime(fix.updatedAt)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
