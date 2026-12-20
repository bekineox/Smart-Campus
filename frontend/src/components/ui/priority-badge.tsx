import { cn } from '@/lib/utils';

const PRIORITY_STYLES: Record<
  string,
  { label: string; dot: string; pulse?: boolean; className: string }
> = {
  CRITICAL: {
    label: 'Critical',
    dot: 'bg-[var(--color-status-critical-fg)]',
    pulse: true,
    className:
      'border-[var(--color-status-critical-border)] bg-[var(--color-status-critical)] text-[var(--color-status-critical-fg)]',
  },
  HIGH: {
    label: 'High',
    dot: 'bg-orange-600 dark:bg-orange-400',
    className:
      'border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-300',
  },
  MEDIUM: {
    label: 'Medium',
    dot: 'bg-[var(--color-status-progress-fg)]',
    className:
      'border-[var(--color-status-progress-border)] bg-[var(--color-status-progress)] text-[var(--color-status-progress-fg)]',
  },
  LOW: {
    label: 'Low',
    dot: 'bg-muted-foreground',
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
    dot: 'bg-muted-foreground',
    className: 'border-border bg-secondary text-secondary-foreground',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] leading-none font-medium tracking-tight',
        style.className,
        className
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 shrink-0 rounded-full',
          style.dot,
          style.pulse && 'motion-safe:animate-pulse'
        )}
        aria-hidden="true"
      />
      {style.label}
    </span>
  );
}
