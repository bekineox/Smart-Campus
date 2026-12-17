import { cn } from '@/lib/utils';
import { STATUS_CONFIG, type IssueStatus } from '@/lib/design-system';

type StatusBadgeProps = {
  status: IssueStatus | string;
  className?: string;
  showDot?: boolean;
};

export function StatusBadge({ status, className, showDot = true }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status as IssueStatus] ?? STATUS_CONFIG.REPORTED;

  return (
    <span
      role="status"
      aria-label={`Status: ${config.label}`}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[12px] leading-none font-medium tracking-tight',
        config.bg,
        config.text,
        config.border,
        className
      )}
    >
      {showDot && (
        <span
          className={cn(
            'h-1.5 w-1.5 shrink-0 rounded-full',
            config.dot,
            config.pulse && 'motion-safe:animate-pulse'
          )}
          aria-hidden="true"
        />
      )}
      {config.label}
    </span>
  );
}
