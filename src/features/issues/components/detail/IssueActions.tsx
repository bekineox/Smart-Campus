'use client';

import { useState } from 'react';
import { AlertTriangle, ArrowUpRight, Ban, CheckCircle2, ClipboardCheck, Loader2 } from 'lucide-react';
import type { DiagnosticSummaryDto } from '@/shared';
import { ROOT_CAUSE_PRESETS } from '@/features/issues/utils/canned-updates';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { IssueStatus, IssueDetailPermissions } from './types';

const STATUS_TRANSITIONS: Record<IssueStatus, IssueStatus[]> = {
  REPORTED: ['ASSIGNED', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS', 'REJECTED'],
  IN_PROGRESS: ['VERIFICATION', 'REJECTED'],
  VERIFICATION: [],
  RESOLVED: [],
  REJECTED: [],
};

const REJECTION_REASON_PRESETS = [
  'Duplicate report',
  'Outside campus scope',
  'Insufficient location details',
  'Already resolved on arrival',
] as const;

interface IssueActionsProps {
  status: IssueStatus;
  permissions: Pick<IssueDetailPermissions, 'canChangeStatus' | 'canReject' | 'canEscalate'>;
  isUpdating?: boolean;
  isEscalating?: boolean;
  escalationError?: string | null;
  escalationCount?: number;
  hasPhoto?: boolean;
  onStatusChange?: (
    status: IssueStatus,
    diagnosticSummary?: DiagnosticSummaryDto | null,
    rejectionReason?: string | null
  ) => void;
  onEscalate?: (note?: string) => void;
}

export function IssueActions({
  status,
  permissions,
  isUpdating = false,
  isEscalating = false,
  escalationError = null,
  escalationCount = 0,
  hasPhoto = false,
  onStatusChange,
  onEscalate,
}: IssueActionsProps) {
  const [showChecklist, setShowChecklist] = useState(false);
  const [rootCause, setRootCause] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [partsUsed, setPartsUsed] = useState('');
  const [safetyTested, setSafetyTested] = useState(true);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showEscalateForm, setShowEscalateForm] = useState(false);
  const [escalationNote, setEscalationNote] = useState('');

  const canReject = permissions.canReject ?? permissions.canChangeStatus;
  const canEscalate = Boolean(
    permissions.canEscalate &&
      onEscalate &&
      status !== 'RESOLVED' &&
      status !== 'REJECTED'
  );
  const nextStatuses = permissions.canChangeStatus
    ? (STATUS_TRANSITIONS[status] ?? []).filter(
        (next) => next !== 'REJECTED' || canReject
      )
    : [];

  if (nextStatuses.length === 0 && !canEscalate) {
    return null;
  }

  const handleSubmitEscalation = (e: React.FormEvent) => {
    e.preventDefault();
    onEscalate?.(escalationNote.trim() || undefined);
    setShowEscalateForm(false);
    setEscalationNote('');
  };

  const handleSubmitVerification = (e: React.FormEvent) => {
    e.preventDefault();
    onStatusChange?.('VERIFICATION', {
      rootCause: rootCause.trim(),
      actionTaken: actionTaken.trim(),
      partsUsed: partsUsed.trim() || null,
      safetyTested,
    });
    setShowChecklist(false);
  };

  const handleSubmitRejection = (e: React.FormEvent) => {
    e.preventDefault();
    onStatusChange?.('REJECTED', null, rejectionReason.trim() || null);
    setShowRejectForm(false);
    setRejectionReason('');
  };

  return (
    <Card className="shadow-xs">
      <CardContent className="p-5">
        <div className="mb-3.5">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workflow Action
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Advance this ticket to its next lifecycle stage.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          {nextStatuses.map((nextStatus) => {
            const needsPhoto = nextStatus === 'VERIFICATION' && !hasPhoto;

            if (nextStatus === 'VERIFICATION' && showChecklist) {
              return (
                <form
                  key={nextStatus}
                  onSubmit={handleSubmitVerification}
                  className="space-y-3 rounded-lg border border-primary/25 bg-primary/[0.03] p-3.5"
                >
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                    <ClipboardCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Pre-Verification Completion Summary</span>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="diag-root-cause" className="text-[11.5px] text-muted-foreground">
                      Root Cause
                    </Label>
                    <div className="flex flex-wrap gap-1">
                      {ROOT_CAUSE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setRootCause(preset)}
                          className="rounded border border-border bg-card px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground hover:border-primary/40 hover:text-primary"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <Input
                      id="diag-root-cause"
                      value={rootCause}
                      onChange={(e) => setRootCause(e.target.value)}
                      maxLength={240}
                      placeholder="e.g. Worn valve seal causing drip"
                      className="h-8 text-[12px]"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="diag-action-taken" className="text-[11.5px] text-muted-foreground">
                      Action Taken
                    </Label>
                    <Input
                      id="diag-action-taken"
                      value={actionTaken}
                      onChange={(e) => setActionTaken(e.target.value)}
                      maxLength={400}
                      placeholder="e.g. Replaced 15mm cartridge and pressure-tested"
                      className="h-8 text-[12px]"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="diag-parts-used" className="text-[11.5px] text-muted-foreground">
                      Parts Used (Optional)
                    </Label>
                    <Input
                      id="diag-parts-used"
                      value={partsUsed}
                      onChange={(e) => setPartsUsed(e.target.value)}
                      maxLength={240}
                      placeholder="e.g. 1x Ceramic Cartridge #P-15"
                      className="h-8 text-[12px]"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-foreground">
                    <input
                      type="checkbox"
                      checked={safetyTested}
                      onChange={(e) => setSafetyTested(e.target.checked)}
                      className="h-4 w-4 rounded border-input accent-primary"
                    />
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Safety &amp; function tested
                    </span>
                  </label>

                  <div className="flex flex-col gap-1.5 pt-1">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isUpdating}
                      className="w-full text-[12px] font-semibold"
                    >
                      {isUpdating && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                      Save Summary &amp; Mark Verification
                    </Button>
                    <div className="flex gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isUpdating}
                        onClick={() => {
                          setShowChecklist(false);
                          onStatusChange?.('VERIFICATION');
                        }}
                        className="flex-1 text-[11.5px]"
                      >
                        Skip Summary
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isUpdating}
                        onClick={() => setShowChecklist(false)}
                        className="text-[11.5px]"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </form>
              );
            }

            if (nextStatus === 'REJECTED' && showRejectForm) {
              return (
                <form
                  key={nextStatus}
                  onSubmit={handleSubmitRejection}
                  className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/[0.04] p-3.5"
                >
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-destructive">
                    <Ban className="h-4 w-4" aria-hidden="true" />
                    <span>Reject &amp; Close Ticket</span>
                  </div>
                  <p className="text-[11.5px] leading-snug text-muted-foreground">
                    Use this for duplicate, invalid, or non-actionable reports. The student will be notified.
                  </p>

                  <div className="space-y-1.5">
                    <Label htmlFor="reject-reason" className="text-[11.5px] text-muted-foreground">
                      Rejection Reason (Optional)
                    </Label>
                    <div className="flex flex-wrap gap-1">
                      {REJECTION_REASON_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setRejectionReason(preset)}
                          className="rounded border border-border bg-card px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <Input
                      id="reject-reason"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      maxLength={400}
                      placeholder="e.g. Duplicate of #ELEC-1042 already in progress"
                      className="h-8 text-[12px]"
                    />
                  </div>

                  <div className="flex gap-1.5 pt-1">
                    <Button
                      type="submit"
                      size="sm"
                      variant="destructive"
                      disabled={isUpdating}
                      className="flex-1 text-[12px] font-semibold"
                    >
                      {isUpdating && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                      Confirm Rejection
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isUpdating}
                      onClick={() => setShowRejectForm(false)}
                      className="text-[11.5px]"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              );
            }

            return (
              <div key={nextStatus} className="flex w-full flex-col gap-1.5">
                <Button
                  variant={nextStatus === 'REJECTED' ? 'outline' : 'default'}
                  size="sm"
                  onClick={() => {
                    if (nextStatus === 'VERIFICATION') {
                      setShowRejectForm(false);
                      setShowChecklist(true);
                    } else if (nextStatus === 'REJECTED') {
                      setShowChecklist(false);
                      setShowRejectForm(true);
                    } else {
                      onStatusChange?.(nextStatus);
                    }
                  }}
                  disabled={isUpdating || needsPhoto}
                  className={
                    nextStatus === 'REJECTED'
                      ? 'w-full justify-start border-destructive/30 text-[12.5px] font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive'
                      : 'w-full justify-start text-[12.5px] font-semibold capitalize'
                  }
                >
                  {isUpdating ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                  {nextStatus === 'REJECTED'
                    ? 'Reject Ticket'
                    : `Mark as ${nextStatus.replaceAll('_', ' ').toLowerCase()}`}
                </Button>
                {needsPhoto && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Upload completion photo before verification
                  </p>
                )}
              </div>
            );
          })}

          {canEscalate && (
            <div className={nextStatuses.length > 0 ? 'mt-2 border-t border-border/60 pt-3' : ''}>
              {showEscalateForm ? (
                <form
                  onSubmit={handleSubmitEscalation}
                  className="space-y-2.5 rounded-lg border border-amber-500/35 bg-amber-500/[0.04] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[12px] font-semibold text-amber-800 dark:text-amber-300">
                    <span className="inline-flex items-center gap-1.5">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      Escalate SLA &amp; Bump Priority
                    </span>
                    {escalationCount > 0 && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10.5px] font-semibold">
                        ×{escalationCount}
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] leading-snug text-muted-foreground">
                    Raises urgency one priority tier (up to Critical) and alerts the assigned technician and campus administrators.
                  </p>
                  <div className="space-y-1">
                    <Label htmlFor="escalate-note" className="text-[11.5px] text-muted-foreground">
                      Escalation Note (Optional)
                    </Label>
                    <Input
                      id="escalate-note"
                      value={escalationNote}
                      onChange={(e) => setEscalationNote(e.target.value)}
                      maxLength={400}
                      placeholder="e.g. Approaching SLA breach — needs immediate dispatch"
                      className="h-8 text-[12px]"
                    />
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isEscalating}
                      className="flex-1 bg-amber-600 text-[12px] font-semibold text-white hover:bg-amber-700"
                    >
                      {isEscalating && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                      Confirm Escalation
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isEscalating}
                      onClick={() => setShowEscalateForm(false)}
                      className="text-[11.5px]"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isEscalating}
                    onClick={() => {
                      setShowChecklist(false);
                      setShowRejectForm(false);
                      setShowEscalateForm(true);
                    }}
                    className="w-full justify-between border-amber-500/35 bg-amber-500/[0.05] text-[12.5px] font-semibold text-amber-800 hover:bg-amber-500/15 dark:text-amber-300"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {isEscalating ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      )}
                      Escalate SLA &amp; Priority
                    </span>
                    {escalationCount > 0 && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums">
                        ×{escalationCount}
                      </span>
                    )}
                  </Button>
                  {escalationError && (
                    <p className="text-[11px] font-medium text-destructive">{escalationError}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
