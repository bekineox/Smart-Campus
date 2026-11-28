'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  ExternalLink,
  Eye,
  Hand,
  Layers,
  Loader2,
  MapPin,
  Play,
  Route as RouteIcon,
  UserCheck,
  UserMinus,
  Wrench,
} from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { formatIssueTicketId } from '@/lib/design-system';
import {
  buildBuildingFieldRoutes,
  getCategoryToolMeta,
  type RouteIssueInput,
} from '@/features/issues/utils/field-route';
import { useCampusAssets } from '@/features/issues/hooks/use-campus-assets';
import {
  formatTechnicianOptionLabel,
  type StaffWorkloadMember,
} from '@/features/departments/utils/staff-workload';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { SlaUrgencyBadge } from '@/features/issues/components/sla-urgency-badge';
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { Button } from '@/components/ui/button';

interface FieldRouteViewProps {
  issues: RouteIssueInput[];
  getHref: (issueId: string) => string;
  currentUserId?: string;
  canAssignStaff?: boolean;
  staffMembers?: StaffWorkloadMember[];
  assigningIssueId?: string | null;
  onAssignStaff?: (issueId: string, staffId: string) => void;
  updatingStatusIssueId?: string | null;
  onStartWork?: (issueId: string) => void;
  claimingIssueId?: string | null;
  onClaimIssue?: (issueId: string) => void;
  onOpenRunSheet?: () => void;
}

export function FieldRouteView({
  issues,
  getHref,
  currentUserId,
  canAssignStaff = false,
  staffMembers = [],
  assigningIssueId = null,
  onAssignStaff,
  updatingStatusIssueId = null,
  onStartWork,
  claimingIssueId = null,
  onClaimIssue,
  onOpenRunSheet,
}: FieldRouteViewProps) {
  const { buildings: knownBuildings } = useCampusAssets();
  const clusters = buildBuildingFieldRoutes(issues, { knownBuildings });
  const [collapsedBuildings, setCollapsedBuildings] = useState<Set<string>>(new Set());

  const totalStops = issues.length;
  const totalOverdue = clusters.reduce((acc, c) => acc + c.overdueCount, 0);
  const totalDueSoon = clusters.reduce((acc, c) => acc + c.dueSoonCount, 0);
  const readyToStartCount = clusters.reduce((acc, c) => acc + c.assignedCount, 0);

  const allCollapsed =
    clusters.length > 0 && clusters.every((c) => collapsedBuildings.has(c.buildingKey));

  const toggleBuilding = (buildingKey: string) => {
    setCollapsedBuildings((prev) => {
      const next = new Set(prev);
      if (next.has(buildingKey)) {
        next.delete(buildingKey);
      } else {
        next.add(buildingKey);
      }
      return next;
    });
  };

  const toggleAllBuildings = () => {
    if (allCollapsed) {
      setCollapsedBuildings(new Set());
    } else {
      setCollapsedBuildings(new Set(clusters.map((c) => c.buildingKey)));
    }
  };

  return (
    <div className="space-y-4">
      {/* Route Summary Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <RouteIcon className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>
              {clusters.length} Building{clusters.length === 1 ? '' : 's'}
            </span>
          </span>
          <span className="text-muted-foreground tabular-nums">
            <strong className="font-semibold text-foreground">{totalStops}</strong> stop
            {totalStops === 1 ? '' : 's'} clustered
          </span>
          {totalOverdue > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              {totalOverdue} Overdue
            </span>
          )}
          {totalDueSoon > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {totalDueSoon} Due Soon
            </span>
          )}
          {readyToStartCount > 0 && (
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {readyToStartCount} ready to start
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {clusters.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={toggleAllBuildings}
              className="h-8 text-[12px] text-muted-foreground"
            >
              {allCollapsed ? 'Expand all' : 'Collapse all'}
            </Button>
          )}
          {onOpenRunSheet && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenRunSheet}
              className="h-8 gap-1.5 text-[12px] font-semibold"
            >
              <ClipboardList className="h-3.5 w-3.5 text-primary" />
              My Shift Run Sheet
            </Button>
          )}
        </div>
      </div>

      {/* Building Stop Clusters */}
      <div className="space-y-4">
        {clusters.map((cluster, clusterIndex) => {
          const isCollapsed = collapsedBuildings.has(cluster.buildingKey);
          const stopNumber = clusterIndex + 1;
          const gpsUrl = cluster.coordinates
            ? `https://www.google.com/maps?q=${encodeURIComponent(`${cluster.coordinates.latitude},${cluster.coordinates.longitude}`)}`
            : null;
          const showFloorHeaders =
            cluster.floors.length > 1 ||
            (cluster.floors.length === 1 && cluster.floors[0].floorKey !== '__general__');

          let runningStopIndex = 0;

          return (
            <section
              key={cluster.buildingKey}
              aria-label={`Building stop ${stopNumber}: ${cluster.buildingName}`}
              className={cn(
                'overflow-hidden rounded-xl border bg-card shadow-xs transition-colors',
                cluster.overdueCount > 0
                  ? 'border-rose-500/35'
                  : cluster.dueSoonCount > 0
                    ? 'border-amber-500/30'
                    : 'border-border'
              )}
            >
              {/* Building Stop Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-secondary/25 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleBuilding(cluster.buildingKey)}
                    aria-expanded={!isCollapsed}
                    aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} ${cluster.buildingName}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>

                  <span className="inline-flex h-7 shrink-0 items-center rounded-md bg-primary px-2.5 text-[11px] font-bold uppercase tracking-wider text-primary-foreground tabular-nums">
                    Stop {stopNumber}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Building2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <h3 className="truncate text-[15px] font-semibold text-foreground">
                        {cluster.buildingName}
                      </h3>
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground tabular-nums">
                        {cluster.totalCount} ticket{cluster.totalCount === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Wrench className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>
                          {cluster.categories
                            .map((cat) => getCategoryToolMeta(cat).label)
                            .join(' · ')}
                        </span>
                      </span>
                      {cluster.earliestDueLabel && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                          Earliest SLA: {cluster.earliestDueLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Building-level urgency badges + tools + map link */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1" aria-label="Tools and categories needed">
                    {cluster.categories.map((cat) => (
                      <CategoryIconBadge
                        key={cat}
                        category={cat}
                        size="sm"
                        className="h-7 w-7"
                      />
                    ))}
                  </div>

                  {cluster.overdueCount > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      {cluster.overdueCount} Overdue
                    </span>
                  ) : cluster.dueSoonCount > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {cluster.dueSoonCount} Due Soon
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      SLA On Track
                    </span>
                  )}

                  {gpsUrl && (
                    <a
                      href={gpsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-background px-2 text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <MapPin className="h-3 w-3" />
                      Map
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Floor -> Room Stops */}
              {!isCollapsed && (
                <div className="divide-y divide-border/60">
                  {cluster.floors.map((floorGroup) => (
                    <div key={floorGroup.floorKey}>
                      {showFloorHeaders && (
                        <div className="flex items-center justify-between border-b border-border/50 bg-muted/40 px-4 py-1.5 text-[11.5px] font-semibold text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-primary/80" aria-hidden="true" />
                            <span className="text-foreground/85">{floorGroup.floorLabel}</span>
                          </span>
                          <span className="tabular-nums">
                            {floorGroup.stops.length} task{floorGroup.stops.length === 1 ? '' : 's'}
                          </span>
                        </div>
                      )}

                      <div className="divide-y divide-border/50">
                        {floorGroup.stops.map(({ issue, parsedLocation, sla }) => {
                          runningStopIndex += 1;
                          const subStep = `${stopNumber}.${runningStopIndex}`;
                          const ticketId = formatIssueTicketId(issue.id, issue.category);
                          const href = getHref(issue.id);
                          const toolMeta = getCategoryToolMeta(issue.category);

                          const leadId = issue.assignedStaffId || issue.assignedStaff?.id;
                          const assigneeName = issue.assignedStaff?.name?.trim();
                          const helperCount = issue.helpers?.length ?? 0;
                          const isLeadForUser = Boolean(currentUserId && leadId === currentUserId);
                          const isHelperForUser = Boolean(
                            currentUserId && issue.helpers?.some((h) => h.userId === currentUserId)
                          );
                          const isAssigning = assigningIssueId === issue.id;
                          const isStarting = updatingStatusIssueId === issue.id;
                          const isClaiming = claimingIssueId === issue.id;

                          const isClaimable = Boolean(
                            onClaimIssue &&
                              !canAssignStaff &&
                              !leadId &&
                              issue.status === 'REPORTED' &&
                              (issue.priority === 'LOW' || issue.priority === 'MEDIUM')
                          );
                          const canStartWork = Boolean(
                            onStartWork &&
                              issue.status === 'ASSIGNED' &&
                              (canAssignStaff || !currentUserId || isLeadForUser)
                          );

                          return (
                            <article
                              key={issue.id}
                              className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/20 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-3">
                                <div className="flex flex-col items-center gap-1 pt-0.5">
                                  <span className="inline-flex h-6 min-w-[2.1rem] items-center justify-center rounded border border-border bg-secondary/50 px-1.5 font-mono text-[11px] font-semibold text-foreground tabular-nums">
                                    {subStep}
                                  </span>
                                </div>

                                <CategoryIconBadge
                                  category={issue.category}
                                  size="sm"
                                  className="mt-0.5 shrink-0"
                                />

                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[11.5px] font-semibold text-foreground/80">
                                      {ticketId}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded bg-secondary/60 px-2 py-0.5 text-[11px] font-medium text-foreground">
                                      <MapPin className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
                                      <span>{parsedLocation.room || parsedLocation.floorRoomLabel}</span>
                                      {parsedLocation.assetTag && (
                                        <span className="font-mono text-[10px] text-muted-foreground">
                                          [{parsedLocation.assetTag}]
                                        </span>
                                      )}
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">
                                      · {toolMeta.toolHint}
                                    </span>
                                  </div>

                                  <Link
                                    href={href}
                                    className="block text-[14px] font-semibold leading-snug text-foreground transition-colors hover:text-primary hover:underline"
                                  >
                                    {issue.title}
                                  </Link>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <PriorityBadge priority={issue.priority} />
                                    <StatusBadge status={issue.status} />
                                    <SlaUrgencyBadge sla={sla} showDueLabel />
                                    {issue.blocker && (
                                      <WorkBlockerBadge blocker={issue.blocker} compact showEta />
                                    )}

                                    {canAssignStaff && onAssignStaff ? (
                                      <div className="inline-flex items-center gap-1.5">
                                        <select
                                          aria-label={`Assign technician to ${issue.title}`}
                                          value={leadId || ''}
                                          onChange={(e) => onAssignStaff(issue.id, e.target.value)}
                                          disabled={isAssigning}
                                          className="h-7 max-w-[190px] rounded-md border border-input bg-background px-2 text-[11.5px] font-medium text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring disabled:opacity-60"
                                        >
                                          <option value="">Unassigned</option>
                                          {staffMembers.map((staff) => (
                                            <option key={staff.id} value={staff.id}>
                                              {formatTechnicianOptionLabel(staff)}
                                            </option>
                                          ))}
                                        </select>
                                        {isAssigning && (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                                        )}
                                      </div>
                                    ) : assigneeName ? (
                                      <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground">
                                        <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                        <span className="font-medium text-foreground">{assigneeName}</span>
                                        {isLeadForUser && (
                                          <span className="rounded bg-primary/10 px-1.5 py-0.2 text-[10px] font-semibold text-primary">
                                            Lead
                                          </span>
                                        )}
                                        {!isLeadForUser && isHelperForUser && (
                                          <span className="rounded bg-amber-500/15 px-1.5 py-0.2 text-[10px] font-semibold text-amber-700">
                                            Assisting
                                          </span>
                                        )}
                                        {helperCount > 0 && (
                                          <span>(+{helperCount})</span>
                                        )}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground">
                                        <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                                        Unassigned
                                      </span>
                                    )}

                                    <span className="text-[11px] text-muted-foreground tabular-nums">
                                      Updated {formatRelativeTime(issue.updatedAt)}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* 1-tap Start / Claim / Inspect Actions */}
                              <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                                {isClaimable && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={isClaiming}
                                    onClick={() => onClaimIssue?.(issue.id)}
                                    className="h-8 flex-1 gap-1.5 border-emerald-500/30 bg-emerald-500/10 px-3 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-500/20 sm:flex-initial"
                                  >
                                    {isClaiming ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Hand className="h-3.5 w-3.5" />
                                    )}
                                    Claim
                                  </Button>
                                )}

                                {canStartWork && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isStarting}
                                    onClick={() => onStartWork?.(issue.id)}
                                    className="h-8 flex-1 gap-1.5 px-3 text-[12px] font-semibold sm:flex-initial"
                                  >
                                    {isStarting ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Play className="h-3.5 w-3.5" />
                                    )}
                                    Start
                                  </Button>
                                )}

                                <Link
                                  href={href}
                                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 text-[12px] font-semibold text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary sm:flex-initial"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Inspect
                                </Link>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
