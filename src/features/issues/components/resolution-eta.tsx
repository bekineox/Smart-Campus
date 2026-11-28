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
    text: 'text-emerald-700 dark:text-emerald-400',
    bg: 'bg-emerald-500/5',
    bar: 'bg-emerald-500',
  },
  verification: {
    icon: AlertCircle,
    text: 'text-[#0F3D36] dark:text-[#7FE0C7]',
    bg: 'bg-[var(--color-status-verification)]/60 dark:bg-teal-500/10',
    bar: 'bg-teal-700 dark:bg-[#7FE0C7]',
  },
  overdue: {
    icon: AlertCircle,
    text: 'text-destructive',
    bg: 'bg-destructive/5',
    bar: 'bg-destructive',
  },
  'due-soon': {
    icon: TimerReset,
    text: 'text-amber-700 dark:text-amber-400',
    bg: 'bg-amber-500/5',
    bar: 'bg-amber-500',
  },
  'on-track': {
    icon: Clock,
    text: 'text-primary',
    bg: 'bg-primary/5',
    bar: 'bg-primary',
  },
  rejected: {
    icon: AlertCircle,
    text: 'text-muted-foreground',
    bg: 'bg-muted/20',
    bar: 'bg-muted-foreground',
  },
} as const;

export function ResolutionETA({ status, priority = 'MEDIUM', createdAt, estimatedAt }: ResolutionETAProps) {
  if (!createdAt && estimatedAt) {
    return (
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <h3 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-foreground">
          <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
          SLA / Resolution ETA
        </h3>
        <div className="flex items-center gap-3 rounded-lg bg-card p-3">
          <Clock className="h-5 w-5 flex-shrink-0 text-foreground" />
          <span className="text-[14px] font-semibold text-foreground">{estimatedAt}</span>
        </div>
      </div>
    );
  }

  const sla = getSlaInfo({ status, priority, createdAt: createdAt ?? new Date() });
  const style = stateStyles[sla.state];
  const Icon = style.icon;

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-card">
      <h3 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-foreground">
        <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
        SLA / Resolution ETA
      </h3>
      <div className={cn('rounded-lg p-4', style.bg)}>
        <div className="flex items-start gap-3">
          <Icon className={cn('mt-0.5 h-5 w-5 flex-shrink-0', style.text)} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={cn('text-[14px] font-bold', style.text)}>{sla.statusText}</span>
              <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                Target: {sla.targetLabel}
              </span>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{sla.detailText}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-background">
              <div
                className={cn('h-full rounded-full transition-all', style.bar)}
                style={{ width: `${sla.progressPercent}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] font-medium text-muted-foreground">Due: {sla.dueLabel}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
