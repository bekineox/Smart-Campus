'use client';

import {
  Check,
  Clock,
  PauseCircle,
  ShieldCheck,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { IssueBlockerInfo } from '@/shared';
import { getSlaInfo } from '@/features/issues/utils/sla';
import { getWorkBlockerMeta } from '@/features/issues/utils/work-blocker';
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';

export interface StudentProgressTrackerIssue {
  id?: string;
  status: string;
  priority?: string | null;
  createdAt: string | Date;
  updatedAt?: string | Date;
  assignedDepartmentId?: string | null;
  assignedDepartment?: { id?: string; name?: string | null } | null;
  assignedStaffId?: string | null;
  assignedStaff?: {
    id?: string;
    name?: string | null;
    availability?: string | null;
    specialty?: string | null;
  } | null;
  blocker?: IssueBlockerInfo | null;
}

interface ProgressStep {
  key: string;
  label: string;
  caption: string;
  state: 'completed' | 'current' | 'paused' | 'upcoming';
}

export function StudentProgressTracker({
  issue,
  className,
}: {
  issue: StudentProgressTrackerIssue;
  className?: string;
}) {
  const status = issue.status;
  const isRejected = status === 'REJECTED';
  const isResolved = status === 'RESOLVED';
  const hasBlocker = Boolean(issue.blocker) && !isResolved && !isRejected;
  const isStaffOnSite =
    issue.assignedStaff?.availability === 'ON_SITE' &&
    (status === 'ASSIGNED' || status === 'IN_PROGRESS');

  const sla = getSlaInfo({
    priority: issue.priority ?? 'MEDIUM',
    status,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  });

  const hasDepartment =
    Boolean(issue.assignedDepartmentId || issue.assignedDepartment?.name) ||
    status === 'ASSIGNED' ||
    status === 'IN_PROGRESS' ||
    status === 'VERIFICATION' ||
    status === 'RESOLVED';
  const hasTechnician =
    Boolean(issue.assignedStaffId || issue.assignedStaff?.id) ||
    status === 'IN_PROGRESS' ||
    status === 'VERIFICATION' ||
    status === 'RESOLVED';

  let currentStepIndex = 0;
  if (isResolved) {
    currentStepIndex = 5;
  } else if (status === 'VERIFICATION') {
    currentStepIndex = 4;
  } else if (status === 'IN_PROGRESS') {
    currentStepIndex = 3;
  } else if (status === 'ASSIGNED' || hasTechnician) {
    currentStepIndex = 2;
  } else if (hasDepartment) {
    currentStepIndex = 1;
  }

  const rawSteps: Array<{ key: string; label: string; caption: string }> = [
    {
      key: 'reported',
      label: 'Reported',
      caption: 'Submitted',
    },
    {
      key: 'routed',
      label: 'Routed to Dept',
      caption: issue.assignedDepartment?.name || (hasDepartment ? 'Routed' : 'In triage'),
    },
    {
      key: 'assigned',
      label: 'Technician Assigned',
      caption: issue.assignedStaff?.name || (hasTechnician ? 'Assigned' : 'Pending crew'),
    },
    {
      key: 'in_progress',
      label: 'Repair In Progress',
      caption: hasBlocker
        ? 'Paused on blocker'
        : isStaffOnSite
          ? 'Crew on site'
          : status === 'IN_PROGRESS'
            ? 'Work underway'
            : 'Repair queue',
    },
    {
      key: 'verification',
      label: 'Ready for Your Verification',
      caption: status === 'VERIFICATION' ? 'Confirm fix now' : 'Final sign-off',
    },
    {
      key: 'resolved',
      label: 'Resolved',
      caption: isResolved ? 'Verified closed' : 'Completion',
    },
  ];

  const steps: ProgressStep[] = rawSteps.map((step, index) => {
    if (isResolved) {
      return { ...step, state: 'completed' };
    }
    if (index < currentStepIndex) {
      return { ...step, state: 'completed' };
    }
    if (index === currentStepIndex) {
      return { ...step, state: hasBlocker ? 'paused' : 'current' };
    }
    return { ...step, state: 'upcoming' };
  });

  const barTone = hasBlocker
    ? 'bg-amber-700 dark:bg-amber-400'
    : sla.state === 'overdue'
      ? 'bg-destructive'
      : sla.state === 'due-soon'
        ? 'bg-amber-700 dark:bg-amber-400'
        : sla.state === 'resolved'
          ? 'bg-emerald-700 dark:bg-emerald-400'
          : sla.state === 'verification'
            ? 'bg-teal-700 dark:bg-[#7FE0C7]'
            : 'bg-primary';

  const statusPillTone = hasBlocker
    ? 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
    : sla.state === 'overdue'
      ? 'border-destructive/30 bg-destructive/10 text-destructive'
      : sla.state === 'due-soon'
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
        : sla.state === 'verification'
          ? 'border-teal-600/25 bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)] dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-[#7FE0C7]'
          : sla.state === 'resolved'
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'border-primary/25 bg-primary/10 text-primary dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-[#7FE0C7]';

  const blockerMeta = issue.blocker ? getWorkBlockerMeta(issue.blocker.reason) : null;

  return (
    <section
      aria-label="Live resolution countdown and progress tracker"
      className={cn(
        'rounded-xl border border-border bg-card p-5 shadow-xs space-y-4',
        className
      )}
    >
      {/* Header + Target SLA badge */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
              <Wrench className="h-4 w-4 text-primary" aria-hidden="true" />
              Live Resolution Progress
            </span>
            {isStaffOnSite && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <UserCheck className="h-3 w-3" aria-hidden="true" />
                Technician On Site
              </span>
            )}
            {hasBlocker && issue.blocker && (
              <WorkBlockerBadge blocker={issue.blocker} compact />
            )}
          </div>
          <p className="text-[12.5px] text-muted-foreground">
            {isRejected
              ? 'This report was closed and is no longer active in the repair queue.'
              : hasBlocker
                ? 'Progress is temporarily paused while the team resolves an external dependency.'
                : status === 'VERIFICATION'
                  ? 'Work is complete — verify whether the issue is fixed to close this ticket.'
                  : isResolved
                    ? 'This issue has been verified fixed and closed.'
                    : 'Track every stage from initial triage to final student sign-off.'}
          </p>
        </div>

        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold',
              statusPillTone
            )}
          >
            {hasBlocker ? (
              <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : status === 'VERIFICATION' ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{hasBlocker ? 'Progress Paused' : sla.statusText}</span>
          </span>
          {!isRejected && (
            <span className="text-[11.5px] font-medium text-muted-foreground">
              Target resolution within {sla.targetLabel}
              {!isResolved && status !== 'VERIFICATION' ? ` · Due ${sla.dueLabel}` : ''}
            </span>
          )}
        </div>
      </div>

      {/* 6-Stage Stepper or Rejected summary */}
      {isRejected ? (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/40 px-4 py-3 text-[13px] text-muted-foreground">
          <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span>Reported → Closed as Rejected</span>
        </div>
      ) : (
        <ol
          aria-label="Repair workflow stages"
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6 lg:gap-2"
        >
          {steps.map((step, index) => {
            const isCompleted = step.state === 'completed';
            const isCurrent = step.state === 'current';
            const isPaused = step.state === 'paused';

            return (
              <li
                key={step.key}
                aria-current={isCurrent || isPaused ? 'step' : undefined}
                className={cn(
                  'relative flex items-start gap-2.5 rounded-lg border p-2.5 transition-colors lg:flex-col lg:gap-2',
                  isCompleted &&
                    'border-emerald-500/25 bg-emerald-500/[0.06]',
                  isCurrent &&
                    'border-primary/40 bg-primary/[0.07] ring-1 ring-primary/20',
                  isPaused &&
                    'border-amber-500/40 bg-amber-500/[0.08] ring-1 ring-amber-500/20',
                  step.state === 'upcoming' &&
                    'border-border/70 bg-background/60 opacity-75'
                )}
              >
                <div className="flex items-center gap-2 lg:w-full lg:justify-between">
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                      isCompleted && 'bg-emerald-700 text-white',
                      isCurrent && 'bg-primary text-primary-foreground',
                      isPaused && 'bg-amber-700 text-white',
                      step.state === 'upcoming' &&
                        'border border-border bg-muted text-muted-foreground'
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : isPaused ? (
                      <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span className="hidden text-[10px] font-medium uppercase tracking-wider text-muted-foreground lg:inline">
                    Step {index + 1}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold leading-tight text-foreground">
                    {step.label}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {step.caption}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* Target Resolution ETA Progress Bar */}
      {!isRejected && (
        <div className="space-y-1.5 rounded-lg border border-border/80 bg-secondary/25 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
            <span className="font-medium text-foreground">
              {sla.detailText}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {isResolved
                ? '100% complete'
                : status === 'VERIFICATION'
                  ? 'Awaiting your confirmation'
                  : `${sla.progressPercent}% of ${sla.targetLabel} SLA window elapsed`}
            </span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={sla.progressPercent}
            aria-label="Target resolution SLA progress"
          >
            <div
              className={cn('h-full rounded-full transition-all duration-300', barTone)}
              style={{ width: `${sla.progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Blocker / Paused ETA explanation */}
      {hasBlocker && issue.blocker && blockerMeta && (
        <div
          role="note"
          aria-label="Blocker and ETA explanation"
          className="flex flex-col gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/[0.08] px-3.5 py-2.5 text-[12px] text-amber-900 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-0.5">
            <p className="font-semibold">
              Paused: {blockerMeta.label}
            </p>
            <p className="text-[11.5px] opacity-90">{blockerMeta.description}</p>
          </div>
          {issue.blocker.etaNote && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amber-500/30 bg-background/80 px-2.5 py-1 text-[11.5px] font-medium text-foreground">
              <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              ETA: {issue.blocker.etaNote}
            </span>
          )}
        </div>
      )}
    </section>
  );
}
