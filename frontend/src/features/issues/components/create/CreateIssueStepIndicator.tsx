import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CreateIssueStepIndicatorProps {
  step: number;
}

const STEPS = [
  { number: 1, label: 'Issue Details', hint: 'Title & category' },
  { number: 2, label: 'Location & Priority', hint: 'Where & urgency' },
  { number: 3, label: 'Review & Evidence', hint: 'Duplicates & media' },
];

export function CreateIssueStepIndicator({ step }: CreateIssueStepIndicatorProps) {
  return (
    <nav aria-label="Report progress" className="rounded-lg border border-border bg-card p-4 shadow-xs">
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {STEPS.map((item) => {
          const isCompleted = step > item.number;
          const isCurrent = step === item.number;

          return (
            <li
              key={item.number}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-md border px-3 py-2.5 transition-colors',
                isCurrent
                  ? 'border-primary/40 bg-primary/[0.04]'
                  : isCompleted
                  ? 'border-emerald-500/25 bg-emerald-500/[0.04]'
                  : 'border-border/60 bg-secondary/20'
              )}
            >
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums',
                  isCompleted
                    ? 'bg-emerald-600 text-white'
                    : isCurrent
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-muted-foreground'
                )}
              >
                {isCompleted ? <Check className="h-3.5 w-3.5" /> : item.number}
              </span>
              <div className="min-w-0">
                <p
                  className={cn(
                    'truncate text-[13px] font-semibold',
                    isCurrent || isCompleted ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {item.label}
                </p>
                <p className="truncate text-[12px] text-muted-foreground">{item.hint}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
