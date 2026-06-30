'use client';

import { CheckCircle2, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { STATUS_CONFIG, type IssueStatus } from '@/lib/design-system';
import { ProgressBar } from '@/components/issues/progress-bar';

export type TimelineStep = {
  key: string;
  label: string;
  description: string;
  timestamp?: string;
  department?: string;
  active: boolean;
  completed: boolean;
};

export type TimelineEvent = {
  id: string;
  message: string;
  timestamp: string;
  actor?: string;
};

const STEP_STATUS: Record<string, IssueStatus> = {
  Reported: 'REPORTED',
  Assigned: 'ASSIGNED',
  'In Progress': 'IN_PROGRESS',
  Verification: 'VERIFICATION',
  Resolved: 'RESOLVED',
  Rejected: 'REJECTED',
};

type StatusTimelineProps = {
  steps: TimelineStep[];
  events?: TimelineEvent[];
  className?: string;
};

<<<<<<< HEAD
export function StatusTimeline({ steps, className }: StatusTimelineProps) {
=======
export function StatusTimeline({ steps, events = [], className }: StatusTimelineProps) {
  const activeStep = [...steps].reverse().find((s) => s.active);
  const currentStatus = activeStep ? (STEP_STATUS[activeStep.label] ?? 'REPORTED') : 'REPORTED';

>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
  return (
    <section
      className={cn('rounded-xl border border-border bg-card p-6 shadow-sm', className)}
      aria-labelledby="status-timeline-heading"
    >
<<<<<<< HEAD
      <h3 id="status-timeline-heading" className="sr-only">
=======
      <ProgressBar status={currentStatus} className="mb-6" />
      <h3
        id="status-timeline-heading"
        className="mb-6 flex items-center gap-2 text-[16px] font-bold text-foreground"
      >
        <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
        Status Timeline
      </h3>

      <div className="space-y-6 relative ml-3 border-l-2 border-border pb-2 pl-6 mt-4">
        {steps.map((step, index) => {
          const statusKey = STEP_STATUS[step.label] ?? 'REPORTED';
          const colors = STATUS_CONFIG[statusKey];

          return (
            <div key={step.key} className="relative w-full">
              {/* Indicator Dot */}
              <div
                className={cn(
                  'absolute -left-[39px] top-0 flex h-7 w-7 items-center justify-center rounded-full font-bold text-[12px] transition-all duration-300 ring-4 ring-card',
                  step.completed
                    ? 'bg-emerald-600 text-white'
                    : step.active
                    ? 'border-2 border-primary bg-primary text-primary-foreground'
                    : 'border-2 border-border bg-card text-muted-foreground'
                )}
              >
                {step.completed ? '✓' : index + 1}
              </div>

              {/* Label & Details */}
              <div className="space-y-1 pt-0.5">
                <p
                  className={cn(
                    'text-[13px] font-bold',
                    step.active || step.completed ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {step.label}
                </p>
                <p className="text-[12px] text-muted-foreground leading-snug max-w-[220px]">
                  {step.description}
                </p>
                {step.timestamp && (
                  <p className="text-[11px] font-medium text-muted-foreground font-mono mt-1">
                    {step.timestamp}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function buildIssueTimelineSteps(issue: {
  status: string;
  createdAt: string;
  updatedAt: string;
  assignedDepartment?: { name?: string } | null;
}): TimelineStep[] {
  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    }) +
    ' · ' +
    new Date(dateString).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });

  const isAssigned = issue.status !== 'REPORTED';
  const isInProgress = !['REPORTED', 'ASSIGNED'].includes(issue.status);
  const isVerification = ['VERIFICATION', 'RESOLVED'].includes(issue.status);
  const isResolved = issue.status === 'RESOLVED';
  const isRejected = issue.status === 'REJECTED';

  const steps: TimelineStep[] = [
    {
      key: 'reported',
      label: 'Reported',
      description: 'Issue submitted by a student.',
      timestamp: formatDate(issue.createdAt),
      active: true,
      completed: isAssigned || isResolved || isRejected,
    },
    {
      key: 'assigned',
      label: 'Assigned',
      description: issue.assignedDepartment
        ? `Routed to ${issue.assignedDepartment.name}.`
        : 'Awaiting department assignment.',
      timestamp: isAssigned ? formatDate(issue.updatedAt) : undefined,
      department: issue.assignedDepartment?.name,
      active: isAssigned,
      completed: isInProgress || isResolved || isRejected,
    },
    {
      key: 'in-progress',
      label: 'In Progress',
      description: 'Maintenance team is actively working on the issue.',
      timestamp: isInProgress && issue.status === 'IN_PROGRESS' ? formatDate(issue.updatedAt) : undefined,
      department: issue.assignedDepartment?.name,
      active: isInProgress && !isVerification && !isResolved,
      completed: isVerification || isResolved || isRejected,
    },
    {
      key: 'verification',
      label: 'Verification',
      description: 'Pending student confirmation that the issue is fixed.',
      timestamp: issue.status === 'VERIFICATION' ? formatDate(issue.updatedAt) : undefined,
      active: issue.status === 'VERIFICATION',
      completed: isResolved,
    },
    {
      key: 'resolved',
      label: 'Resolved',
      description: 'Issue confirmed as resolved.',
      timestamp: isResolved ? formatDate(issue.updatedAt) : undefined,
      active: isResolved,
      completed: isResolved,
    },
  ];

  if (isRejected) {
    steps.push({
      key: 'rejected',
      label: 'Rejected',
      description: 'Issue was rejected or closed.',
      timestamp: formatDate(issue.updatedAt),
      active: true,
      completed: true,
    });
  }

  return steps;
}
