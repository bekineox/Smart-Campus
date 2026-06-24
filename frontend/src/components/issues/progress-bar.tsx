'use client';

import { cn } from '@/lib/utils';
import { STATUS_CONFIG, type IssueStatus } from '@/lib/design-system';

const STATUS_PROGRESS: Record<string, number> = {
  REPORTED: 0,
  ASSIGNED: 25,
  IN_PROGRESS: 50,
  VERIFICATION: 75,
  RESOLVED: 100,
  REJECTED: 100,
};

const STATUS_STEPS = [
  { key: 'REPORTED', label: 'Reported' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'VERIFICATION', label: 'Verification' },
  { key: 'RESOLVED', label: 'Resolved' },
];

export function ProgressBar({ status, className }: { status: IssueStatus | string; className?: string }) {
  const progress = STATUS_PROGRESS[status] ?? 0;
  const filledBlocks = Math.round(progress / 10);
  const emptyBlocks = 10 - filledBlocks;
  const currentProgress = STATUS_PROGRESS[status] ?? 0;

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center gap-3">
        <div className="flex-1 rounded-lg bg-secondary/50 p-3 font-mono text-[13px] font-bold text-foreground">
          <div className="flex items-center gap-2">
            <span className="text-primary">
              {'█'.repeat(filledBlocks)}
              {'░'.repeat(emptyBlocks)}
            </span>
            <span className="text-[12px] font-semibold text-muted-foreground">{progress}%</span>
          </div>
        </div>
      </div>
      <div className="flex justify-between px-1">
        {STATUS_STEPS.map((step) => {
          const stepProgress = STATUS_PROGRESS[step.key] ?? 0;
          const isActive = step.key === status;
          const isCompleted = stepProgress < currentProgress;

          return (
            <div key={step.key} className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  'h-2 w-2 rounded-full',
                  isActive ? 'bg-primary ring-2 ring-primary/20' : isCompleted ? 'bg-primary' : 'bg-muted'
                )}
              />
              <span
                className={cn(
                  'text-[9px] font-medium uppercase tracking-wider',
                  isActive ? 'text-primary font-bold' : isCompleted ? 'text-foreground' : 'text-muted-foreground'
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
