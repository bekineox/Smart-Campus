import { CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { IssueStatus, IssueDetailPermissions } from './types';

const TIMELINE_STEPS: Array<{ status: IssueStatus; label: string }> = [
  { status: 'REPORTED', label: 'Reported' },
  { status: 'ASSIGNED', label: 'Assigned' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'VERIFICATION', label: 'Verification' },
  { status: 'RESOLVED', label: 'Resolved' },
];

const STATUS_TRANSITIONS: Record<IssueStatus, IssueStatus[]> = {
  REPORTED: ['ASSIGNED', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['VERIFICATION'],
  VERIFICATION: [],
  RESOLVED: [],
  REJECTED: [],
};

interface IssueStatusTimelineProps {
  status: IssueStatus;
  permissions: Pick<IssueDetailPermissions, 'canChangeStatus'>;
  isUpdating?: boolean;
  hasPhoto?: boolean;
  onStatusChange?: (status: IssueStatus) => void;
}

export function IssueStatusTimeline({
  status,
  permissions,
  isUpdating = false,
  hasPhoto = false,
  onStatusChange,
}: IssueStatusTimelineProps) {
  const currentIndex = TIMELINE_STEPS.findIndex((step) => step.status === status);
  const nextStatuses = permissions.canChangeStatus ? (STATUS_TRANSITIONS[status] ?? []) : [];

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-foreground">Timeline</h2>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          {status.replaceAll('_', ' ').toLowerCase()}
        </span>
      </div>

      <ol className="space-y-4">
        {TIMELINE_STEPS.map((step, index) => {
          const isCompleted = currentIndex >= index;
          const isCurrent = status === step.status;

          return (
            <li key={step.status} className="flex items-center gap-3">
              {isCompleted ? (
                <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-600" />
              ) : (
                <Circle className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
              )}
              <span
                className={`text-[14px] font-medium ${
                  isCurrent || isCompleted ? 'text-foreground' : 'text-muted-foreground'
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      {nextStatuses.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase text-muted-foreground">
            Next Action
          </p>
          <div className="flex flex-col gap-2">
            {nextStatuses.map((nextStatus) => {
              const needsPhoto = nextStatus === 'VERIFICATION' && !hasPhoto;
              return (
                <div key={nextStatus} className="flex flex-col gap-1 w-full">
                  <Button
                    variant={nextStatus === 'REJECTED' ? 'outline' : 'default'}
                    size="sm"
                    onClick={() => onStatusChange?.(nextStatus)}
                    disabled={isUpdating || needsPhoto}
                    className="justify-start text-[12px] font-semibold w-full"
                  >
                    {isUpdating ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                    Mark as {nextStatus.replaceAll('_', ' ').toLowerCase()}
                  </Button>
                  {needsPhoto && (
                    <p className="text-[10px] text-amber-600 font-medium">⚠️ Completion photo required</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
