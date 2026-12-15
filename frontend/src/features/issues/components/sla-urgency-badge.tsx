import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SlaInfo } from '@/features/issues/utils/sla';

export const SLA_PILL_STYLES: Record<SlaInfo['state'], string> = {
  overdue:
    'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300',
  'due-soon':
    'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300',
  'on-track':
    'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
  verification:
    'border-teal-600/25 bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)] dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-[#7FE0C7]',
  resolved: 'border-border bg-secondary/70 text-muted-foreground',
  rejected: 'border-border bg-secondary/70 text-muted-foreground',
};

export function getCompactSlaLabel(state: SlaInfo['state']): string {
  switch (state) {
    case 'overdue':
      return 'Overdue';
    case 'due-soon':
      return 'Due soon';
    case 'on-track':
      return 'On track';
    case 'verification':
      return 'Awaiting verify';
    case 'resolved':
      return 'Resolved';
    case 'rejected':
      return 'Closed';
  }
}

export function SlaUrgencyBadge({
  sla,
  showDueLabel = false,
  className,
}: {
  sla: SlaInfo;
  showDueLabel?: boolean;
  className?: string;
}) {
  const showDue =
    showDueLabel && sla.state !== 'resolved' && sla.state !== 'rejected';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums',
        SLA_PILL_STYLES[sla.state],
        className
      )}
      title={sla.detailText}
    >
      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{getCompactSlaLabel(sla.state)}</span>
      {showDue && (
        <span className="opacity-85">· Due {sla.dueLabel}</span>
      )}
    </span>
  );
}
