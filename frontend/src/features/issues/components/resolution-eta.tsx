import { AlertCircle, CheckCircle2, Clock, TimerReset } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getSlaInfo } from '@/features/issues/utils/sla';

type ResolutionETAProps = {
  status: string;
  priority?: string;
  createdAt?: string | Date;
  estimatedAt?: string | null;
};

const stateStyles = {
  resolved: {
    icon: CheckCircle2,
    text: 'text-[var(--color-status-resolved-fg)]',
    bg: 'bg-[var(--color-status-resolved)]',
    bar: 'bg-emerald-600 dark:bg-emerald-400',
  },
  verification: {
    icon: AlertCircle,
    text: 'text-[var(--color-status-verification-fg)]',
    bg: 'bg-[var(--color-status-verification)]',
    bar: 'bg-sky-600 dark:bg-sky-400',
  },
  overdue: {
    icon: AlertCircle,
    text: 'text-[var(--color-status-critical-fg)]',
    bg: 'bg-[var(--color-status-critical)]',
    bar: 'bg-rose-600 dark:bg-rose-400',
  },
  'due-soon': {
    icon: TimerReset,
    text: 'text-[var(--color-status-progress-fg)]',
    bg: 'bg-[var(--color-status-progress)]',
    bar: 'bg-amber-600 dark:bg-amber-400',
  },
  'on-track': {
    icon: Clock,
    text: 'text-[var(--accent-signal-foreground)]',
    bg: 'bg-[var(--accent-signal-soft)]',
    bar: 'bg-[var(--accent-signal)]',
  },
  rejected: {
    icon: AlertCircle,
    text: 'text-muted-foreground',
    bg: 'bg-muted/40',
    bar: 'bg-muted-foreground',
  },
} as const;

export function ResolutionETA({ status, priority = 'MEDIUM', createdAt, estimatedAt }: ResolutionETAProps) {
  if (!createdAt && estimatedAt) {
    return (
      <div className="mica-surface rounded-lg p-4">
        <h3 className="mb-3 flex items-center gap-2 text-[14px] font-semibold tracking-tight text-foreground">
          <Clock className="h-4 w-4 text-[var(--accent-signal)]" aria-hidden="true" />
          SLA / Resolution ETA
        </h3>
        <div className="flex items-center gap-3 rounded-md border border-border bg-muted/30 p-3">
          <Clock className="h-4 w-4 flex-shrink-0 text-foreground" />
          <span className="font-mono text-[13px] font-semibold text-foreground">{estimatedAt}</span>
        </div>
      </div>
    );
  }

  const sla = getSlaInfo({ status, priority, createdAt: createdAt ?? new Date() });
  const style = stateStyles[sla.state];
  const Icon = style.icon;

  return (
    <div className="mica-surface rounded-lg p-4">
      <h3 className="mb-3 flex items-center gap-2 text-[14px] font-semibold tracking-tight text-foreground">
        <Clock className="h-4 w-4 text-[var(--accent-signal)]" aria-hidden="true" />
        SLA / Resolution ETA
      </h3>
      <div className={cn('rounded-md border border-border p-3.5', style.bg)}>
        <div className="flex items-start gap-3">
          <Icon className={cn('mt-0.5 h-4 w-4 flex-shrink-0', style.text)} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={cn('text-[13px] font-semibold', style.text)}>{sla.statusText}</span>
              <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[10.5px] font-medium text-muted-foreground">
                Target: {sla.targetLabel}
              </span>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{sla.detailText}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-background">
              <div
                className={cn('h-full rounded-full transition-all', style.bar)}
                style={{ width: `${sla.progressPercent}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-[11px] font-medium text-muted-foreground">Due: {sla.dueLabel}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
