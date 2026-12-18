'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ClipboardList,
  Clock,
  Eye,
  Loader2,
  MapPin,
  Play,
  Route as RouteIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatIssueTicketId } from '@/lib/design-system';
import {
  buildBuildingFieldRoutes,
  getCategoryToolMeta,
  type RouteIssueInput,
} from '@/features/issues/utils/field-route';
import { useCampusAssets } from '@/features/issues/hooks/use-campus-assets';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { SlaUrgencyBadge } from '@/features/issues/components/sla-urgency-badge';
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback/empty-state';

interface DashboardFieldRouteCardProps {
  issues: RouteIssueInput[];
  isLoading?: boolean;
  currentUserId?: string;
  isManager?: boolean;
  updatingStatusIssueId?: string | null;
  onStartWork?: (issueId: string) => void;
  onOpenRunSheet?: () => void;
}

export function DashboardFieldRouteCard({
  issues,
  isLoading = false,
  currentUserId,
  isManager = false,
  updatingStatusIssueId = null,
  onStartWork,
  onOpenRunSheet,
}: DashboardFieldRouteCardProps) {
  const { buildings: knownBuildings } = useCampusAssets();
  const clusters = buildBuildingFieldRoutes(issues, { activeOnly: true, knownBuildings });
  const visibleClusters = clusters.slice(0, 4);
  const totalStops = clusters.reduce((acc, c) => acc + c.totalCount, 0);
  const overdueStops = clusters.reduce((acc, c) => acc + c.overdueCount, 0);

  return (
    <Card className="py-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <RouteIcon className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
              Daily Field Route
            </h2>
            {!isLoading && totalStops > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[12px] font-semibold text-primary tabular-nums">
                {clusters.length} building{clusters.length === 1 ? '' : 's'} · {totalStops} stop
                {totalStops === 1 ? '' : 's'}
              </span>
            )}
            {!isLoading && overdueStops > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[12px] font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                {overdueStops} overdue
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Active jobs clustered by Building → Floor / Room so you clear a building in one trip
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenRunSheet && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenRunSheet}
              disabled={isLoading || totalStops === 0}
              className="h-8 gap-1.5 text-[12px] font-semibold"
            >
              <ClipboardList className="h-3.5 w-3.5 text-primary" />
              My Shift Run Sheet
            </Button>
          )}
          <ButtonLink
            href="/department/issues?view=route"
            variant="ghost"
            size="sm"
            className="h-8 gap-1 text-[12px] font-medium text-primary"
          >
            Route View
            <ArrowRight className="h-3.5 w-3.5" />
          </ButtonLink>
        </div>
      </div>

      <CardContent className="p-4">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div key={idx} className="h-36 animate-pulse rounded-lg border border-border bg-secondary/40" />
            ))}
          </div>
        ) : clusters.length === 0 ? (
          <EmptyState
            icon={RouteIcon}
            title="No active field stops"
            description="Assigned and in-progress tickets grouped by building will appear here."
            action={
              <ButtonLink href="/department/issues" variant="outline" size="sm">
                Open Work Queue
              </ButtonLink>
            }
          />
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {visibleClusters.map((cluster, idx) => {
                const stopNum = idx + 1;
                return (
                  <section
                    key={cluster.buildingKey}
                    aria-label={`Route stop ${stopNum}: ${cluster.buildingName}`}
                    className={cn(
                      'flex flex-col overflow-hidden rounded-lg border bg-background',
                      cluster.overdueCount > 0
                        ? 'border-rose-500/35'
                        : cluster.dueSoonCount > 0
                          ? 'border-amber-500/30'
                          : 'border-border'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-secondary/30 px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex h-5 items-center rounded bg-primary px-1.5 text-[12px] font-bold uppercase text-primary-foreground tabular-nums">
                          Stop {stopNum}
                        </span>
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <h3 className="truncate text-[13.5px] font-semibold text-foreground">
                          {cluster.buildingName}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-1">
                          {cluster.categories.slice(0, 3).map((cat) => (
                            <CategoryIconBadge
                              key={cat}
                              category={cat}
                              size="sm"
                              className="h-6 w-6 rounded"
                            />
                          ))}
                        </div>
                        {cluster.overdueCount > 0 ? (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[12px] font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                            {cluster.overdueCount} overdue
                          </span>
                        ) : cluster.dueSoonCount > 0 ? (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[12px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                            {cluster.dueSoonCount} due soon
                          </span>
                        ) : (
                          <span className="rounded bg-secondary px-1.5 py-0.5 text-[12px] font-medium text-muted-foreground tabular-nums">
                            {cluster.totalCount} stop{cluster.totalCount === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-border/50">
                      {cluster.stops.slice(0, 3).map(({ issue, parsedLocation, sla }) => {
                        const ticketId = formatIssueTicketId(issue.id, issue.category);
                        const toolMeta = getCategoryToolMeta(issue.category);
                        const leadId = issue.assignedStaffId || issue.assignedStaff?.id;
                        const canStart = Boolean(
                          onStartWork &&
                            issue.status === 'ASSIGNED' &&
                            (isManager || !currentUserId || leadId === currentUserId)
                        );
                        const isStarting = updatingStatusIssueId === issue.id;

                        return (
                          <div
                            key={issue.id}
                            className="flex items-center justify-between gap-2.5 px-3.5 py-2.5"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                                <span className="font-mono font-semibold text-muted-foreground">
                                  {ticketId}
                                </span>
                                <span className="inline-flex items-center gap-1 truncate rounded bg-secondary/70 px-1.5 py-0.2 font-medium text-foreground">
                                  <MapPin className="h-2.5 w-2.5 shrink-0 text-primary" aria-hidden="true" />
                                  <span className="truncate">{parsedLocation.floorRoomLabel}</span>
                                </span>
                              </div>
                              <Link
                                href={`/department/issues/${issue.id}`}
                                className="block truncate text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
                                title={issue.title}
                              >
                                {issue.title}
                              </Link>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <PriorityBadge priority={issue.priority} className="px-1.5 py-0 text-[12px]" />
                                <StatusBadge status={issue.status} className="px-1.5 py-0 text-[12px]" />
                                <SlaUrgencyBadge sla={sla} className="px-1.5 py-0 text-[12px]" />
                                {issue.blocker && (
                                  <WorkBlockerBadge
                                    blocker={issue.blocker}
                                    compact
                                    className="px-1.5 py-0 text-[12px]"
                                  />
                                )}
                                <span className="inline-flex items-center gap-0.5 text-[12px] text-muted-foreground tabular-nums">
                                  <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                                  {sla.dueLabel} · {toolMeta.label}
                                </span>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              {canStart && (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={isStarting}
                                  onClick={() => onStartWork?.(issue.id)}
                                  className="h-7 gap-1 px-2 text-[12px] font-semibold"
                                >
                                  {isStarting ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Play className="h-3 w-3" />
                                  )}
                                  Start
                                </Button>
                              )}
                              <Link
                                href={`/department/issues/${issue.id}`}
                                className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2 text-[12px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                              >
                                <Eye className="h-3 w-3" />
                                Inspect
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {cluster.stops.length > 3 && (
                      <div className="border-t border-border/50 bg-secondary/15 px-3.5 py-1.5 text-[12px]">
                        <Link
                          href="/department/issues?view=route"
                          className="font-medium text-primary hover:underline"
                        >
                          +{cluster.stops.length - 3} more stop{cluster.stops.length - 3 === 1 ? '' : 's'} in {cluster.buildingName} →
                        </Link>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>

            {clusters.length > visibleClusters.length && (
              <div className="flex justify-end pt-1">
                <Link
                  href="/department/issues?view=route"
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                >
                  View all {clusters.length} buildings in Route View
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
