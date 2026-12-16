'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import {
  AlertTriangle,
  Building2,
  Check,
  ClipboardList,
  Clock,
  Eye,
  Loader2,
  MapPin,
  Play,
  Printer,
  Wrench,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatIssueTicketId } from '@/lib/design-system';
import {
  buildBuildingFieldRoutes,
  getCategoryToolMeta,
  selectRunSheetIssues,
  type RouteIssueInput,
} from '@/features/issues/utils/field-route';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import {
  SlaUrgencyBadge,
  getCompactSlaLabel,
} from '@/features/issues/components/sla-urgency-badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { Button } from '@/components/ui/button';

export interface ShiftRunSheetProps {
  issues: RouteIssueInput[];
  technicianName?: string | null;
  departmentName?: string | null;
  currentUserId?: string;
  isManager?: boolean;
  getHref: (issueId: string) => string;
  updatingStatusIssueId?: string | null;
  onStartWork?: (issueId: string) => void;
}

interface ShiftRunSheetModalProps extends ShiftRunSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scope?: 'mine' | 'all';
  onScopeChange?: (scope: 'mine' | 'all') => void;
}

function formatShiftDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ShiftRunSheetModal({
  open,
  onOpenChange,
  issues,
  technicianName,
  departmentName,
  currentUserId,
  isManager = false,
  getHref,
  updatingStatusIssueId = null,
  onStartWork,
  scope: controlledScope,
  onScopeChange,
}: ShiftRunSheetModalProps) {
  const myAssignedCount = useMemo(
    () => selectRunSheetIssues(issues, { currentUserId, scope: 'mine' }).length,
    [issues, currentUserId]
  );

  const [internalScope, setInternalScope] = useState<'mine' | 'all'>(() =>
    isManager && myAssignedCount === 0 ? 'all' : 'mine'
  );

  const activeScope = controlledScope ?? internalScope;
  const setScope = (next: 'mine' | 'all') => {
    if (onScopeChange) {
      onScopeChange(next);
    } else {
      setInternalScope(next);
    }
  };

  // Keep per-shift check-off state on mobile while technician works through stops
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

  const scopedIssues = useMemo(() => {
    const selected = selectRunSheetIssues(issues, {
      currentUserId,
      scope: activeScope,
    });
    return selected;
  }, [issues, currentUserId, activeScope]);

  const clusters = useMemo(
    () => buildBuildingFieldRoutes(scopedIssues, { activeOnly: true }),
    [scopedIssues]
  );

  const totalJobs = scopedIssues.length;
  const overdueCount = clusters.reduce((acc, c) => acc + c.overdueCount, 0);
  const dueSoonCount = clusters.reduce((acc, c) => acc + c.dueSoonCount, 0);
  const checkedCount = scopedIssues.filter((i) => checkedIds.has(i.id)).length;

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] print:hidden data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          className="fixed inset-x-0 bottom-0 top-8 z-50 flex flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl outline-none print:hidden sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[88vh] sm:w-[calc(100%-2rem)] sm:max-w-3xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg"
          aria-label="My Shift Run Sheet"
        >
          {/* Sticky Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-card px-4 py-3.5 sm:px-6">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ClipboardList className="h-4 w-4" />
                </span>
                <div>
                  <DialogPrimitive.Title className="text-[16px] font-bold tracking-tight text-foreground">
                    My Shift Run Sheet
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="text-[12px] text-muted-foreground">
                    {technicianName || 'Field Technician'}
                    {departmentName ? ` · ${departmentName}` : ''} · {formatShiftDate()}
                  </DialogPrimitive.Description>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrint}
                disabled={totalJobs === 0}
                className="h-8 gap-1.5 text-[12px] font-semibold"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Sheet
              </Button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close run sheet"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Summary Strip + Scope Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-secondary/25 px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span className="font-semibold text-foreground tabular-nums">
                {totalJobs} job{totalJobs === 1 ? '' : 's'}
              </span>
              <span className="text-muted-foreground tabular-nums">
                across {clusters.length} building{clusters.length === 1 ? '' : 's'}
              </span>
              {overdueCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                  <AlertTriangle className="h-3 w-3" />
                  {overdueCount} overdue
                </span>
              )}
              {dueSoonCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                  <Clock className="h-3 w-3" />
                  {dueSoonCount} due soon
                </span>
              )}
              {totalJobs > 0 && (
                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums">
                  {checkedCount}/{totalJobs} checked
                </span>
              )}
            </div>

            {isManager && (
              <div
                className="inline-flex rounded-md border border-border bg-background p-0.5 text-[11.5px]"
                role="group"
                aria-label="Run sheet scope"
              >
                <button
                  type="button"
                  aria-pressed={activeScope === 'mine'}
                  onClick={() => setScope('mine')}
                  className={cn(
                    'rounded px-2.5 py-1 font-medium transition-colors',
                    activeScope === 'mine'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  My Assigned ({myAssignedCount})
                </button>
                <button
                  type="button"
                  aria-pressed={activeScope === 'all'}
                  onClick={() => setScope('all')}
                  className={cn(
                    'rounded px-2.5 py-1 font-medium transition-colors',
                    activeScope === 'all'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  All Active
                </button>
              </div>
            )}
          </div>

          {/* Scrollable Building Route Checklist */}
          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
            {clusters.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-12 text-center">
                <ClipboardList className="h-8 w-8 text-muted-foreground/50" />
                <p className="mt-3 text-[14px] font-semibold text-foreground">
                  No active jobs on this shift sheet
                </p>
                <p className="mt-1 max-w-sm text-[12.5px] text-muted-foreground">
                  {activeScope === 'mine'
                    ? 'You currently have no active assigned tickets. Claim tickets from the Open Pool or switch scope.'
                    : 'All department tickets are currently resolved or closed.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {clusters.map((cluster, idx) => {
                  const stopNum = idx + 1;
                  return (
                    <section
                      key={cluster.buildingKey}
                      className="overflow-hidden rounded-lg border border-border bg-background"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/35 px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 items-center rounded bg-primary px-2 text-[10.5px] font-bold uppercase tracking-wider text-primary-foreground tabular-nums">
                            Building {stopNum}
                          </span>
                          <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                          <h3 className="text-[13.5px] font-semibold text-foreground">
                            {cluster.buildingName}
                          </h3>
                          <span className="text-[11.5px] text-muted-foreground tabular-nums">
                            ({cluster.totalCount} stop{cluster.totalCount === 1 ? '' : 's'})
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {cluster.categories.map((cat) => (
                            <span
                              key={cat}
                              className="inline-flex items-center gap-1 rounded border border-border bg-card px-1.5 py-0.5 text-[10.5px] font-medium text-foreground"
                            >
                              <Wrench className="h-2.5 w-2.5 text-muted-foreground" aria-hidden="true" />
                              {getCategoryToolMeta(cat).label}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="divide-y divide-border/60">
                        {cluster.stops.map(({ issue, parsedLocation, sla }, stopIdx) => {
                          const isChecked = checkedIds.has(issue.id);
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
                              className={cn(
                                'flex flex-col gap-2.5 px-3.5 py-3 transition-colors sm:flex-row sm:items-center sm:justify-between',
                                isChecked && 'bg-emerald-500/[0.04]'
                              )}
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={isChecked}
                                  aria-label={`Mark ${issue.title} checked on shift sheet`}
                                  onClick={() => toggleCheck(issue.id)}
                                  className={cn(
                                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors',
                                    isChecked
                                      ? 'border-emerald-600 bg-emerald-600 text-white'
                                      : 'border-input bg-card text-transparent hover:border-primary'
                                  )}
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>

                                <CategoryIconBadge
                                  category={issue.category}
                                  size="sm"
                                  className="mt-0.5 shrink-0"
                                />

                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                    <span className="font-mono font-semibold text-muted-foreground tabular-nums">
                                      #{stopNum}.{stopIdx + 1} · {ticketId}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 font-medium text-foreground">
                                      <MapPin className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                                      {parsedLocation.floorRoomLabel}
                                    </span>
                                  </div>

                                  <p
                                    className={cn(
                                      'text-[13.5px] font-semibold text-foreground',
                                      isChecked && 'line-through opacity-65'
                                    )}
                                  >
                                    {issue.title}
                                  </p>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <PriorityBadge priority={issue.priority} />
                                    <StatusBadge status={issue.status} />
                                    <SlaUrgencyBadge sla={sla} showDueLabel />
                                    <span className="text-[11px] text-muted-foreground">
                                      · {toolMeta.toolHint}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
                                {canStart && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isStarting}
                                    onClick={() => onStartWork?.(issue.id)}
                                    className="h-7 gap-1 px-2.5 text-[11.5px] font-semibold"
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
                                  href={getHref(issue.id)}
                                  onClick={() => onOpenChange(false)}
                                  className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-[11.5px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                                >
                                  <Eye className="h-3 w-3" />
                                  Inspect
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Ink-friendly printable shift run sheet rendered only when printing (`hidden print:block`).
 */
export function ShiftRunSheetPrintView({
  issues,
  technicianName,
  departmentName,
  currentUserId,
  scope = 'mine',
}: {
  issues: RouteIssueInput[];
  technicianName?: string | null;
  departmentName?: string | null;
  currentUserId?: string;
  scope?: 'mine' | 'all';
}) {
  const scopedIssues = selectRunSheetIssues(issues, {
    currentUserId,
    scope,
  });
  const clusters = buildBuildingFieldRoutes(scopedIssues, { activeOnly: true });
  const overdueCount = clusters.reduce((acc, c) => acc + c.overdueCount, 0);

  return (
    <section
      aria-label="Printable Shift Run Sheet"
      className="hidden print:block space-y-5 bg-white text-slate-900"
    >
      {/* Print Header */}
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Smart Campus Facilities · Technician Shift Run Sheet
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-950">
            Daily Field Route — {technicianName || 'Field Technician'}
          </h1>
          <p className="mt-0.5 text-[11.5px] text-slate-700">
            {departmentName ? `${departmentName} Department · ` : ''}
            {scopedIssues.length} active job{scopedIssues.length === 1 ? '' : 's'} across{' '}
            {clusters.length} building{clusters.length === 1 ? '' : 's'}
            {overdueCount > 0 ? ` · ${overdueCount} SLA Overdue` : ''}
          </p>
        </div>
        <div className="text-right text-[11px] text-slate-700">
          <p className="font-semibold text-slate-950">{formatShiftDate()}</p>
          <p>Printed {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
      </div>

      {clusters.length === 0 ? (
        <div className="rounded border border-slate-300 p-4 text-[12px] text-slate-700">
          No active jobs assigned on this shift run sheet.
        </div>
      ) : (
        <div className="space-y-4">
          {clusters.map((cluster, idx) => {
            const stopNum = idx + 1;
            const toolsSummary = cluster.categories
              .map((c) => {
                const meta = getCategoryToolMeta(c);
                return `${meta.label} (${meta.toolHint})`;
              })
              .join(' · ');

            return (
              <div
                key={cluster.buildingKey}
                className="break-inside-avoid rounded border border-slate-400"
              >
                <div className="flex items-center justify-between border-b border-slate-400 bg-slate-100 px-3 py-2">
                  <div>
                    <span className="mr-2 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Stop {stopNum}
                    </span>
                    <span className="text-[13px] font-bold text-slate-950">
                      {cluster.buildingName}
                    </span>
                    <span className="ml-2 text-[11px] text-slate-700">
                      ({cluster.totalCount} job{cluster.totalCount === 1 ? '' : 's'})
                    </span>
                  </div>
                  <div className="text-[10.5px] font-medium text-slate-700">
                    Tools / Categories: {toolsSummary}
                  </div>
                </div>

                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-300 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                      <th className="w-7 px-2 py-1.5">Done</th>
                      <th className="w-16 px-2 py-1.5">Stop / ID</th>
                      <th className="px-2 py-1.5">Floor / Room &amp; Issue</th>
                      <th className="w-28 px-2 py-1.5">Category / Tools</th>
                      <th className="w-24 px-2 py-1.5">Priority</th>
                      <th className="w-36 px-2 py-1.5">SLA Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {cluster.stops.map(({ issue, parsedLocation, sla }, stopIdx) => {
                      const ticketId = formatIssueTicketId(issue.id, issue.category);
                      const toolMeta = getCategoryToolMeta(issue.category);

                      return (
                        <tr key={issue.id} className="align-top">
                          <td className="px-2 py-2 text-center font-mono text-[12px]">[ ]</td>
                          <td className="px-2 py-2 font-mono text-[10.5px] font-semibold text-slate-900">
                            <div>#{stopNum}.{stopIdx + 1}</div>
                            <div className="text-slate-600">{ticketId}</div>
                          </td>
                          <td className="px-2 py-2">
                            <div className="font-semibold text-slate-950">
                              {parsedLocation.floorRoomLabel}
                            </div>
                            <div className="text-slate-800">{issue.title}</div>
                          </td>
                          <td className="px-2 py-2 text-slate-800">
                            <div className="font-semibold">{toolMeta.label}</div>
                            <div className="text-[10px] text-slate-600">{toolMeta.toolHint}</div>
                          </td>
                          <td className="px-2 py-2 font-semibold text-slate-900">
                            <div>{issue.priority ?? 'MEDIUM'}</div>
                            <div className="text-[10px] font-normal text-slate-600">
                              {issue.status.replaceAll('_', ' ')}
                            </div>
                          </td>
                          <td className="px-2 py-2 tabular-nums">
                            <div className="font-semibold text-slate-950">
                              {getCompactSlaLabel(sla.state)}
                            </div>
                            <div className="text-[10px] text-slate-700">Due {sla.dueLabel}</div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}

      {/* Shift Sign-off */}
      <div className="break-inside-avoid rounded border border-slate-300 p-3 text-[11px] text-slate-700">
        <div className="grid grid-cols-3 gap-4 pt-3">
          <div className="border-t border-slate-400 pt-1">Technician Signature</div>
          <div className="border-t border-slate-400 pt-1">Shift Start / End Time</div>
          <div className="border-t border-slate-400 pt-1">Supervisor Review</div>
        </div>
      </div>
    </section>
  );
}
