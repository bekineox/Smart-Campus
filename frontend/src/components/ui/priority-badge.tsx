import { cn } from '@/lib/utils';

const PRIORITY_STYLES: Record<
  string,
  { label: string; className: string }
> = {
  CRITICAL: {
    label: 'Critical',
    className:
      'border-[var(--color-status-critical-fg)]/20 bg-[var(--color-status-critical)] text-[var(--color-status-critical-fg)]',
  },
  HIGH: {
    label: 'High',
    className:
      'border-[#C2410C]/20 bg-[#FFF7ED] text-[#C2410C] dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
  },
  MEDIUM: {
    label: 'Medium',
    className:
      'border-[var(--color-status-progress-fg)]/20 bg-[var(--color-status-progress)] text-[var(--color-status-progress-fg)]',
  },
  LOW: {
    label: 'Low',
    className:
      'border-border bg-secondary text-secondary-foreground',
  },
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: string;
  className?: string;
}) {
  const key = priority?.toUpperCase() ?? 'MEDIUM';
  const style = PRIORITY_STYLES[key] ?? {
    label: priority || 'Medium',
    className: 'border-border bg-secondary text-secondary-foreground',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight',
        style.className,
        className
      )}
    >
      {style.label}
    </span>
  );
}
