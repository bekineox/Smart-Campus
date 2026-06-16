'use client';

import { CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { STATUS_CONFIG, type IssueStatus } from '@/lib/design-system';

export type TimelineStep = {
  key: string;
  label: string;
  description: string;
  timestamp?: string;
  department?: string;
  active: boolean;
  completed: boolean;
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
  className?: string;
};

export function StatusTimeline({ steps, className }: StatusTimelineProps) {
  return (
    <section
      className={cn('rounded-xl border border-border bg-card p-5 shadow-card', className)}
      aria-labelledby="status-timeline-heading"
    >
      <h3
        id="status-timeline-heading"
        className="mb-6 flex items-center gap-2 text-[16px] font-bold text-foreground"
      >
        <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
        Status Timeline
      </h3>

      <ol className="relative ml-3 space-y-8 border-l-2 border-border py-2 pl-6">
        {steps.map((step) => {
          const statusKey = STEP_STATUS[step.label] ?? 'REPORTED';
          const colors = STATUS_CONFIG[statusKey];

          return (
            <li key={step.key} className="relative">
              <span
                className={cn(
                  'absolute -left-[31px] top-1 flex h-4 w-4 rounded-full ring-4 ring-card',
                  step.completed ? colors.dot : step.active ? 'border-2 border-primary bg-card' : 'border-2 border-border bg-card'
                )}
                aria-hidden="true"
              />

              <div className="space-y-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p
                    className={cn(
                      'text-[14px] font-bold',
                      step.active || step.completed ? 'text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    {step.label}
                  </p>
                  {step.timestamp && (
                    <time
                      dateTime={step.timestamp}
                      className="font-mono text-[10px] font-medium text-muted-foreground"
                    >
                      {step.timestamp}
                    </time>
                  )}
                </div>

                <p
                  className={cn(
                    'text-[12px] leading-relaxed',
                    step.active || step.completed ? 'text-secondary-foreground' : 'text-muted-foreground'
                  )}
                >
                  {step.description}
                </p>

                {step.department && (
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Department: {step.department}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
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
