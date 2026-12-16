import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SlaInfo } from '@/features/issues/utils/sla';

export const SLA_PILL_STYLES: Record<SlaInfo['state'], string> = {
  overdue:
    'border-[var(--color-status-critical-border)] bg-[var(--color-status-critical)] text-[var(--color-status-critical-fg)]',
  'due-soon':
    'border-[var(--color-status-progress-border)] bg-[var(--color-status-progress)] text-[var(--color-status-progress-fg)]',
  'on-track':
    'border-[var(--color-status-resolved-border)] bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]',
  verification:
    'border-[var(--color-status-verification-border)] bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)]',
  resolved: 'border-border bg-secondary text-muted-foreground',
  rejected: 'border-border bg-secondary text-muted-foreground',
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
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums',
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
