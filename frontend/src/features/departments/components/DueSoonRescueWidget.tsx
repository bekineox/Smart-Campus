'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { formatIssueTicketId } from '@/lib/design-system';
import { getSlaInfo, type SlaTargetHoursMap } from '@/features/issues/utils/sla';
import {
  formatTechnicianOptionLabel,
  pickLeastBusyTechnician,
  type StaffWorkloadMember,
} from '@/features/departments/utils/staff-workload';
import type { RouteIssueInput } from '@/features/issues/utils/field-route';
import { SlaUrgencyBadge } from '@/features/issues/components/sla-urgency-badge';
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface DueSoonRescueWidgetProps {
  issues: RouteIssueInput[];
  slaTargets?: SlaTargetHoursMap | null;
  staffMembers: StaffWorkloadMember[];
  isLoading?: boolean;
  updatingIssueId?: string | null;
  onReassignLead: (issueId: string, staffId: string) => void;
  onAddHelper: (issueId: string, helperStaffIds: string[]) => void;
}

export function DueSoonRescueWidget({
  issues,
  slaTargets = null,
  staffMembers,
  isLoading = false,
  updatingIssueId = null,
  onReassignLead,
  onAddHelper,
}: DueSoonRescueWidgetProps) {
  const [helperPickerIssueId, setHelperPickerIssueId] = useState<string | null>(null);
  const suggestedTech = pickLeastBusyTechnician(staffMembers);

  const dueSoonItems = issues
    .map((issue) => ({
      issue,
      sla: getSlaInfo(
        {
          status: issue.status,
          priority: issue.priority,
          createdAt: issue.createdAt,
          updatedAt: issue.updatedAt,
        },
        slaTargets
      ),
    }))
    .filter(({ sla }) => sla.state === 'due-soon')
    .sort((a, b) => a.sla.dueAt.getTime() - b.sla.dueAt.getTime());

  return (
    <Card
      aria-label="Due-Soon SLA Rescue Queue"
      className={
        dueSoonItems.length > 0
          ? 'border-amber-500/35 bg-amber-500/[0.02] py-0'
          : 'py-0'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <AlertTriangle
              className={
                dueSoonItems.length > 0
                  ? 'h-4 w-4 text-amber-600'
                  : 'h-4 w-4 text-primary dark:text-sky-300'
              }
              aria-hidden="true"
            />
            <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
              Due-Soon SLA Rescue Queue
            </h2>
            {!isLoading && (
              <span
                className={
                  dueSoonItems.length > 0
                    ? 'rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums'
                    : 'rounded-full bg-[var(--color-status-resolved)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-status-resolved-fg)] tabular-nums'
                }
              >
                {dueSoonItems.length} at risk
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Tickets in the final 25% of their SLA window — reassign or reinforce with helper crew before breach
          </p>
        </div>

        <Link
          href="/department/issues?tab=overdue"
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
        >
          View SLA / Critical queue
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <CardContent className="p-4">
        {isLoading ? (
          <div className="space-y-3">
            <div className="h-24 animate-pulse rounded-lg bg-secondary/50" />
          </div>
        ) : dueSoonItems.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-4 py-3 text-[12.5px] font-medium text-[var(--color-status-open-fg)] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-sky-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              No tickets are currently in the final 25% SLA warning window.
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            {dueSoonItems.slice(0, 6).map(({ issue, sla }) => {
              const ticketId = formatIssueTicketId(issue.id, issue.category);
              const leadId = issue.assignedStaffId || issue.assignedStaff?.id || '';
              const existingHelperIds = (issue.helpers ?? []).map((h) => h.userId);
              const availableHelpers = staffMembers.filter(
                (m) => m.id !== leadId && !existingHelperIds.includes(m.id)
              );
              const isBusy = updatingIssueId === issue.id;
              const isPickerOpen = helperPickerIssueId === issue.id;
              const canAutoRescue =
                Boolean(suggestedTech) && suggestedTech!.id !== leadId;

              return (
                <article
                  key={issue.id}
                  className="rounded-lg border border-amber-500/30 bg-card p-3.5 shadow-[inset_0_1px_0_var(--specular-edge)] space-y-3"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                          {ticketId}
                        </span>
                        <PriorityBadge priority={issue.priority} />
                        <StatusBadge status={issue.status} />
                        <SlaUrgencyBadge sla={sla} showDueLabel />
                        {issue.blocker && (
                          <WorkBlockerBadge blocker={issue.blocker} compact />
                        )}
                      </div>

                      <Link
                        href={`/department/issues/${issue.id}`}
                        className="block text-[14px] font-semibold text-foreground hover:text-primary hover:underline"
                      >
                        {issue.title}
                      </Link>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {issue.location}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300 tabular-nums">
                          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {sla.detailText}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                          Lead: {issue.assignedStaff?.name ?? 'Unassigned'}
                          {existingHelperIds.length > 0 &&
                            ` (+${existingHelperIds.length} crew)`}
                        </span>
                      </div>

                      {/* SLA window progress bar */}
                      <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-amber-500 transition-all"
                          style={{ width: `${sla.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* 1-Click Rescue Controls */}
                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <select
                        aria-label={`Reassign lead for ${issue.title}`}
                        value={leadId}
                        disabled={isBusy}
                        onChange={(e) => onReassignLead(issue.id, e.target.value)}
                        className="h-8 max-w-[200px] rounded-lg border border-input bg-card px-2 text-[12px] font-medium text-foreground outline-none focus:border-primary disabled:opacity-50"
                      >
                        <option value="">Unassigned</option>
                        {staffMembers.map((staff) => (
                          <option key={staff.id} value={staff.id}>
                            {formatTechnicianOptionLabel(staff)}
                          </option>
                        ))}
                      </select>

                      {canAutoRescue && suggestedTech && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => onReassignLead(issue.id, suggestedTech.id)}
                          className="h-8 gap-1 border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-2.5 text-[11.5px] font-semibold text-[var(--color-status-open-fg)] hover:bg-[var(--surface-hover)] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-sky-300"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3" />
                          )}
                          Reassign to {suggestedTech.name?.split(' ')[0] || 'Tech'}
                        </Button>
                      )}

                      {availableHelpers.length > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() =>
                            setHelperPickerIssueId(isPickerOpen ? null : issue.id)
                          }
                          aria-expanded={isPickerOpen}
                          className="h-8 gap-1 px-2.5 text-[11.5px] font-semibold"
                        >
                          <UserPlus className="h-3 w-3 text-primary" />
                          Add Helper Crew
                        </Button>
                      )}

                      <Link
                        href={`/department/issues/${issue.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11.5px] font-semibold text-foreground hover:border-primary/40 hover:text-primary"
                      >
                        Inspect
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  {isPickerOpen && availableHelpers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
                      <span className="mr-1 text-[11px] font-semibold text-muted-foreground">
                        1-click add helper:
                      </span>
                      {availableHelpers.map((helper) => (
                        <button
                          key={helper.id}
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            onAddHelper(issue.id, [...existingHelperIds, helper.id]);
                            setHelperPickerIssueId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/40 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] hover:text-foreground disabled:opacity-50"
                        >
                          <UserPlus className="h-3 w-3" />
                          {helper.name || helper.email} ({helper.activeCount})
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
