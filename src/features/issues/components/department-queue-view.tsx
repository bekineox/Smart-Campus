'use client';

import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Hand,
  LayoutGrid,
  LayoutList,
  Loader2,
  MapPin,
  Play,
  Route as RouteIcon,
  UserCheck,
  UserMinus,
} from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { formatIssueTicketId, type IssueLike } from '@/lib/design-system';
import { getSlaInfo } from '@/features/issues/utils/sla';
import { isPoolClaimableTicket } from '@/features/issues/utils/issue-permissions';
import {
  formatTechnicianOptionLabel,
  type StaffWorkloadMember,
} from '@/features/departments/utils/staff-workload';
import { IssueCard } from '@/features/issues/components/issue-card';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { FieldRouteView } from '@/features/issues/components/FieldRouteView';
import { SlaUrgencyBadge } from '@/features/issues/components/sla-urgency-badge';
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { Button } from '@/components/ui/button';
import { CardSkeletonList, TableSkeleton } from '@/components/ui/feedback/loading-state';
import { EmptyState } from '@/components/ui/feedback/empty-state';

export type QueueViewMode = 'table' | 'cards' | 'route';

export type QueueIssueItem = IssueLike & {
  assignedStaffId?: string | null;
  assignedStaff?: { id?: string; name?: string | null; email?: string | null } | null;
  helpers?: Array<{ userId: string; user?: { id?: string; name?: string | null } | null }>;
};

export type StaffOption = StaffWorkloadMember;

export function QueueViewToggle({
  value,
  onChange,
  showRouteOption = true,
  className,
}: {
  value: QueueViewMode;
  onChange: (next: QueueViewMode) => void;
  showRouteOption?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-md border border-border bg-card p-0.5 shadow-xs',
        className
      )}
      role="group"
      aria-label="Queue layout view"
    >
      <button
        type="button"
        onClick={() => onChange('table')}
        aria-pressed={value === 'table'}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[12px] font-medium transition-colors',
          value === 'table'
            ? 'bg-primary text-primary-foreground shadow-xs'
            : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
        )}
      >
        <LayoutList className="h-3.5 w-3.5" />
        List
      </button>
      <button
        type="button"
        onClick={() => onChange('cards')}
        aria-pressed={value === 'cards'}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[12px] font-medium transition-colors',
          value === 'cards'
            ? 'bg-primary text-primary-foreground shadow-xs'
            : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
        )}
      >
        <LayoutGrid className="h-3.5 w-3.5" />
        Cards
      </button>
      {showRouteOption && (
        <button
          type="button"
          onClick={() => onChange('route')}
          aria-pressed={value === 'route'}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[12px] font-medium transition-colors',
            value === 'route'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
          )}
        >
          <RouteIcon className="h-3.5 w-3.5" />
          By Building
        </button>
      )}
    </div>
  );
}

interface DepartmentQueueViewProps {
  issues: QueueIssueItem[];
  viewMode: QueueViewMode;
  isLoading: boolean;
  getHref: (issueId: string) => string;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: React.ReactNode;
  currentUserId?: string;
  canAssignStaff?: boolean;
  staffMembers?: StaffOption[];
  assigningIssueId?: string | null;
  onAssignStaff?: (issueId: string, staffId: string) => void;
  updatingStatusIssueId?: string | null;
  onStartWork?: (issueId: string) => void;
  claimingIssueId?: string | null;
  onClaimIssue?: (issueId: string) => void;
  escalatingIssueId?: string | null;
  onEscalateIssue?: (issueId: string) => void;
  selectable?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (issueId: string) => void;
  onToggleSelectAll?: (checked: boolean) => void;
  onOpenRunSheet?: () => void;
}

export function DepartmentQueueView({
  issues,
  viewMode,
  isLoading,
  getHref,
  emptyTitle,
  emptyDescription,
  emptyAction,
  currentUserId,
  canAssignStaff = false,
  staffMembers = [],
  assigningIssueId = null,
  onAssignStaff,
  updatingStatusIssueId = null,
  onStartWork,
  claimingIssueId = null,
  onClaimIssue,
  escalatingIssueId = null,
  onEscalateIssue,
  selectable = false,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onOpenRunSheet,
}: DepartmentQueueViewProps) {
  if (isLoading) {
    return viewMode === 'table' ? (
      <TableSkeleton rows={6} columns={6} />
    ) : (
      <CardSkeletonList count={6} />
    );
  }

  if (issues.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  if (viewMode === 'route') {
    return (
      <FieldRouteView
        issues={issues}
        getHref={getHref}
        currentUserId={currentUserId}
        canAssignStaff={canAssignStaff}
        staffMembers={staffMembers}
        assigningIssueId={assigningIssueId}
        onAssignStaff={onAssignStaff}
        updatingStatusIssueId={updatingStatusIssueId}
        onStartWork={onStartWork}
        claimingIssueId={claimingIssueId}
        onClaimIssue={onClaimIssue}
        onOpenRunSheet={onOpenRunSheet}
      />
    );
  }

  if (viewMode === 'cards') {
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {issues.map((issue) => (
          <IssueCard key={issue.id} issue={issue} href={getHref(issue.id)} />
        ))}
      </div>
    );
  }

  const allVisibleSelected =
    selectable &&
    issues.length > 0 &&
    issues.every((issue) => selectedIds?.has(issue.id));

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-secondary/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {selectable && (
                <th className="w-10 py-2.5 pl-4 pr-1">
                  <input
                    type="checkbox"
                    checked={Boolean(allVisibleSelected)}
                    onChange={(e) => onToggleSelectAll?.(e.target.checked)}
                    aria-label="Select all visible issues"
                    className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
                  />
                </th>
              )}
              <th className={cn('py-2.5 pr-3', selectable ? 'pl-2' : 'pl-4')}>Issue</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Priority</th>
              <th className="px-3 py-2.5 whitespace-nowrap">SLA Target</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Status</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Assignee</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Updated</th>
              <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60 text-[13px]">
            {issues.map((issue) => {
              const ticketId = formatIssueTicketId(issue.id, issue.category);
              const sla = getSlaInfo({
                status: issue.status,
                priority: issue.priority,
                createdAt: issue.createdAt,
                updatedAt: issue.updatedAt,
              });
              const href = getHref(issue.id);
              const leadId = issue.assignedStaffId || issue.assignedStaff?.id;
              const assigneeName = issue.assignedStaff?.name?.trim();
              const helperCount = issue.helpers?.length ?? 0;
              const isHelperForUser = Boolean(
                currentUserId && issue.helpers?.some((h) => h.userId === currentUserId)
              );
              const isLeadForUser = Boolean(currentUserId && leadId === currentUserId);
              const isAssigning = assigningIssueId === issue.id;
              const isStarting = updatingStatusIssueId === issue.id;
              const isClaiming = claimingIssueId === issue.id;
              const isEscalating = escalatingIssueId === issue.id;
              const escalationCount = issue.escalationCount ?? 0;
              const isClaimable = Boolean(
                onClaimIssue &&
                  !canAssignStaff &&
                  isPoolClaimableTicket(issue)
              );
              const canStartWork = Boolean(
                onStartWork &&
                  issue.status === 'ASSIGNED' &&
                  (canAssignStaff || (!currentUserId && Boolean(leadId)) || isLeadForUser || isHelperForUser)
              );
              const canEscalateRow = Boolean(
                canAssignStaff &&
                  onEscalateIssue &&
                  issue.status !== 'RESOLVED' &&
                  issue.status !== 'REJECTED'
              );
              const isSelected = Boolean(selectable && selectedIds?.has(issue.id));

              return (
                <tr
                  key={issue.id}
                  className={cn(
                    'group transition-colors',
                    isSelected ? 'bg-primary/[0.04] hover:bg-primary/[0.07]' : 'hover:bg-secondary/25'
                  )}
                >
                  {selectable && (
                    <td className="py-3 pl-4 pr-1 align-middle">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect?.(issue.id)}
                        aria-label={`Select ${issue.title}`}
                        className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
                      />
                    </td>
                  )}
                  <td className={cn('min-w-[260px] py-3 pr-3', selectable ? 'pl-2' : 'pl-4')}>
                    <div className="flex items-start gap-3">
                      <CategoryIconBadge
                        category={issue.category}
                        size="sm"
                        className="mt-0.5 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <Link
                          href={href}
                          className="block font-medium text-foreground transition-colors group-hover:text-primary hover:underline"
                        >
                          {issue.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground">
                          <span className="font-mono font-semibold text-foreground/75">
                            {ticketId}
                          </span>
                          {escalationCount > 0 && (
                            <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                              Escalated ×{escalationCount}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 max-w-[220px] truncate">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">{issue.location}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3 whitespace-nowrap align-middle">
                    <PriorityBadge priority={issue.priority} />
                  </td>

                  <td className="px-3 py-3 whitespace-nowrap align-middle">
                    <div className="flex flex-col items-start gap-0.5">
                      <SlaUrgencyBadge sla={sla} />
                      {sla.state !== 'resolved' && sla.state !== 'rejected' && (
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          Due {sla.dueLabel}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-3 py-3 whitespace-nowrap align-middle">
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge status={issue.status} />
                      {issue.blocker && <WorkBlockerBadge blocker={issue.blocker} compact />}
                    </div>
                  </td>

                  <td className="px-3 py-3 whitespace-nowrap align-middle">
                    {canAssignStaff && onAssignStaff ? (
                      <div className="space-y-1">
                        <div className="relative inline-flex items-center">
                          <select
                            aria-label={`Assign technician to ${issue.title}`}
                            value={leadId || ''}
                            onChange={(e) => onAssignStaff(issue.id, e.target.value)}
                            disabled={isAssigning}
                            className="h-8 max-w-[210px] rounded-md border border-input bg-background px-2 pr-6 text-[12px] font-medium text-foreground outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-ring disabled:opacity-60"
                          >
                            <option value="">Unassigned</option>
                            {staffMembers.map((staff) => (
                              <option key={staff.id} value={staff.id}>
                                {formatTechnicianOptionLabel(staff)}
                              </option>
                            ))}
                          </select>
                          {isAssigning && (
                            <Loader2 className="ml-1.5 h-3.5 w-3.5 animate-spin text-muted-foreground" />
                          )}
                        </div>
                        {helperCount > 0 && (
                          <p
                            className="text-[11px] text-muted-foreground"
                            title={issue.helpers
                              ?.map((h) => h.user?.name || 'Technician')
                              .join(', ')}
                          >
                            +{helperCount} assisting crew
                          </p>
                        )}
                      </div>
                    ) : assigneeName ? (
                      <div className="space-y-0.5">
                        <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-foreground">
                          <UserCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span className="max-w-[140px] truncate">{assigneeName}</span>
                          {isLeadForUser && (
                            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                              Lead
                            </span>
                          )}
                          {!isLeadForUser && isHelperForUser && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                              Assisting
                            </span>
                          )}
                        </div>
                        {helperCount > 0 && (
                          <p className="text-[11px] text-muted-foreground">
                            +{helperCount} assisting
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
                        <UserMinus className="h-3.5 w-3.5 shrink-0" />
                        Unassigned
                      </span>
                    )}
                  </td>

                  <td className="px-3 py-3 whitespace-nowrap align-middle text-[12px] text-muted-foreground tabular-nums">
                    {formatRelativeTime(issue.updatedAt)}
                  </td>

                  <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap align-middle">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {isClaimable && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isClaiming}
                          onClick={() => onClaimIssue?.(issue.id)}
                          className="h-7 gap-1 border-emerald-500/30 bg-emerald-500/10 px-2 text-[11.5px] font-semibold text-emerald-700 hover:bg-emerald-500/20"
                        >
                          {isClaiming ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Hand className="h-3 w-3" />
                          )}
                          Claim
                        </Button>
                      )}
                      {canStartWork && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isStarting}
                          onClick={() => onStartWork?.(issue.id)}
                          className="h-7 gap-1 border-primary/30 bg-primary/5 px-2 text-[11.5px] font-semibold text-primary hover:bg-primary/10"
                        >
                          {isStarting ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                          Start
                        </Button>
                      )}
                      {canEscalateRow && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isEscalating}
                          onClick={() => onEscalateIssue?.(issue.id)}
                          className="h-7 gap-1 border-amber-500/35 bg-amber-500/10 px-2 text-[11.5px] font-semibold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                        >
                          {isEscalating ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <ArrowUpRight className="h-3 w-3" />
                          )}
                          Escalate
                        </Button>
                      )}
                      <Link
                        href={href}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-background px-2.5 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                      >
                        Open
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
