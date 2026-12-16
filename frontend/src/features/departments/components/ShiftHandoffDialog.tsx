'use client';

import { useEffect, useState } from 'react';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import {
  ArrowRightLeft,
  Check,
  Inbox,
  Loader2,
  MapPin,
  Moon,
  UserMinus,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatIssueTicketId } from '@/lib/design-system';
import type { ShiftHandoffAction, StaffAvailability } from '@/shared';
import { getAvailabilityLabel } from '@/features/departments/utils/staff-workload';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

export interface ShiftHandoffTicket {
  id: string;
  title: string;
  category: string;
  status: string;
  priority: string;
  location: string;
  assignmentRole?: 'LEAD' | 'HELPER';
  createdAt: string;
  updatedAt: string;
}

export interface ShiftHandoffTeammate {
  id: string;
  name: string;
  availability: StaffAvailability;
  specialty?: string | null;
  isManager?: boolean;
  activeCount: number;
}

interface ShiftHandoffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  openTickets: ShiftHandoffTicket[];
  teammates: ShiftHandoffTeammate[];
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onSubmit: (payload: {
    action: ShiftHandoffAction;
    targetStaffId?: string | null;
    handoffNote?: string | null;
    issueIds: string[];
  }) => void;
}

export function ShiftHandoffDialog({
  open,
  onOpenChange,
  openTickets,
  teammates,
  isSubmitting = false,
  errorMessage = null,
  onSubmit,
}: ShiftHandoffDialogProps) {
  const activeTeammates = teammates.filter((t) => t.availability !== 'OFF_DUTY');
  const preferredTeammate = activeTeammates[0] ?? teammates[0] ?? null;

  const [action, setAction] = useState<ShiftHandoffAction>('RELEASE');
  const [targetStaffId, setTargetStaffId] = useState<string>(
    preferredTeammate?.id ?? ''
  );
  const [handoffNote, setHandoffNote] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(openTickets.map((t) => t.id))
  );

  useEffect(() => {
    if (!open) return;
    setSelectedIds(new Set(openTickets.map((t) => t.id)));
    const nextActive = teammates.filter((t) => t.availability !== 'OFF_DUTY');
    const nextPreferred = nextActive[0] ?? teammates[0] ?? null;
    setTargetStaffId(nextPreferred?.id ?? '');
    setAction(nextActive.length > 0 ? 'TRANSFER' : 'RELEASE');
    setHandoffNote('');
  }, [open, openTickets, teammates]);

  const toggleTicket = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectedList = openTickets
    .filter((t) => selectedIds.has(t.id))
    .map((t) => t.id);

  const canSubmit =
    !isSubmitting &&
    (action === 'KEEP' ||
      (selectedList.length > 0 &&
        (action !== 'TRANSFER' || Boolean(targetStaffId))));

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      action,
      targetStaffId: action === 'TRANSFER' ? targetStaffId : null,
      handoffNote: handoffNote.trim() || null,
      issueIds: action === 'KEEP' ? openTickets.map((t) => t.id) : selectedList,
    });
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          aria-label="1-Click Shift Handoff"
          className="fixed inset-x-0 bottom-0 top-10 z-50 flex flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[88vh] sm:w-[calc(100%-2rem)] sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <Moon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <DialogPrimitive.Title className="text-[16px] font-bold text-foreground">
                  Clocking Off Duty — Shift Handoff
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 text-[12.5px] text-muted-foreground">
                  You still have{' '}
                  <strong className="font-semibold text-foreground tabular-nums">
                    {openTickets.length}
                  </strong>{' '}
                  open ticket{openTickets.length === 1 ? '' : 's'} assigned. Hand them off so SLA targets don&apos;t stall.
                </DialogPrimitive.Description>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              aria-label="Cancel shift handoff"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleConfirm} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {/* Handoff Strategy */}
              <div className="space-y-2">
                <Label className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Choose Handoff Action
                </Label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    disabled={teammates.length === 0 || isSubmitting}
                    onClick={() => setAction('TRANSFER')}
                    className={cn(
                      'flex items-start gap-3 rounded-lg border p-3 text-left transition-colors disabled:opacity-50',
                      action === 'TRANSFER'
                        ? 'border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] ring-1 ring-primary/20'
                        : 'border-border bg-background hover:bg-secondary/40'
                    )}
                  >
                    <ArrowRightLeft className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-foreground">
                        Transfer to Teammate
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {teammates.length === 0
                          ? 'No other active teammates available in your department.'
                          : 'Reassign selected tickets or assisting crew roles to an available teammate or manager.'}
                      </p>
                    </div>
                  </button>

                  {action === 'TRANSFER' && teammates.length > 0 && (
                    <div className="pl-2">
                      <Label htmlFor="handoff-teammate-select" className="sr-only">
                        Select teammate for shift handoff
                      </Label>
                      <select
                        id="handoff-teammate-select"
                        aria-label="Select teammate for shift handoff"
                        value={targetStaffId}
                        disabled={isSubmitting}
                        onChange={(e) => setTargetStaffId(e.target.value)}
                        className="h-9 w-full rounded-lg border border-input bg-card px-3 text-[12.5px] font-medium text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
                      >
                        <option value="">Choose a teammate...</option>
                        {teammates.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name}
                            {member.isManager ? ' · Manager' : ''} · {getAvailabilityLabel(member.availability)} ({member.activeCount} active
                            {member.specialty ? ` · ${member.specialty}` : ''})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setAction('RELEASE')}
                    className={cn(
                      'flex items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                      action === 'RELEASE'
                        ? 'border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] ring-1 ring-primary/20'
                        : 'border-border bg-background hover:bg-secondary/40'
                    )}
                  >
                    <Inbox className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <div>
                      <p className="text-[13px] font-semibold text-foreground">
                        Release to Department Queue
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        Unassign yourself so managers or on-shift technicians can pick these up immediately.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setAction('KEEP')}
                    className={cn(
                      'flex items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                      action === 'KEEP'
                        ? 'border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] ring-1 ring-primary/20'
                        : 'border-border bg-background hover:bg-secondary/40'
                    )}
                  >
                    <UserMinus className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <div>
                      <p className="text-[13px] font-semibold text-foreground">
                        Keep Assigned &amp; Clock Off Duty
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        Remain lead technician (notifies department managers with your shift note).
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Open Tickets List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Open Tickets ({selectedList.length}/{openTickets.length} selected)
                  </Label>
                </div>

                <div className="max-h-48 divide-y divide-border/60 overflow-y-auto rounded-lg border border-border bg-background">
                  {openTickets.map((ticket) => {
                    const checked = action === 'KEEP' || selectedIds.has(ticket.id);
                    const ticketId = formatIssueTicketId(ticket.id, ticket.category);
                    return (
                      <div
                        key={ticket.id}
                        className="flex items-start gap-2.5 px-3 py-2.5 text-[12px]"
                      >
                        {action !== 'KEEP' && (
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            aria-label={`Include ${ticket.title} in handoff`}
                            disabled={isSubmitting}
                            onClick={() => toggleTicket(ticket.id)}
                            className={cn(
                              'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                              checked
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-input bg-card text-transparent'
                            )}
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                              {ticketId}
                            </span>
                            <PriorityBadge priority={ticket.priority} className="px-1.5 py-0 text-[10px]" />
                            <StatusBadge status={ticket.status} className="px-1.5 py-0 text-[10px]" />
                            {ticket.assignmentRole === 'HELPER' ? (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                Assisting
                              </span>
                            ) : ticket.assignmentRole === 'LEAD' ? (
                              <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                Lead
                              </span>
                            ) : null}
                          </div>
                          <p className="truncate font-semibold text-foreground">{ticket.title}</p>
                          <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{ticket.location}</span>
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Brief Handoff Note */}
              <div className="space-y-1.5">
                <Label htmlFor="shift-handoff-note" className="text-[12.5px] font-medium text-foreground">
                  Brief Shift Handoff Note (Optional)
                </Label>
                <Textarea
                  id="shift-handoff-note"
                  rows={2}
                  maxLength={500}
                  disabled={isSubmitting}
                  value={handoffNote}
                  onChange={(e) => setHandoffNote(e.target.value)}
                  placeholder="e.g. Isolated breaker in Lab 204; spare fuse requested from main store."
                  className="resize-none text-[12.5px]"
                />
                <p className="text-[11px] text-muted-foreground">
                  Posted as an internal handoff note on the ticket timeline for your incoming team.
                </p>
              </div>

              {errorMessage && (
                <p role="alert" className="text-[12.5px] font-medium text-destructive">
                  {errorMessage}
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-secondary/20 px-5 py-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => onOpenChange(false)}
              >
                Stay On Shift
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={!canSubmit}
                className="gap-1.5 font-semibold"
              >
                {isSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
                Complete Handoff &amp; Clock Off Duty
              </Button>
            </div>
          </form>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
