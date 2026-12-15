import { cn } from '@/lib/utils';

type MarkSize = 'xs' | 'sm' | 'md' | 'lg';
type MarkTone = 'primary' | 'inverted';

const MARK_SIZE_MAP: Record<MarkSize, string> = {
  xs: 'h-6 w-6 rounded-[6px]',
  sm: 'h-8 w-8 rounded-lg',
  md: 'h-9 w-9 rounded-lg',
  lg: 'h-10 w-10 rounded-lg',
};

/**
 * Geometric institutional brand mark shared across favicon, marketing, auth, and portal navigation.
 */
export function SmartCampusMark({
  size = 'md',
  tone = 'primary',
  className,
}: {
  size?: MarkSize;
  tone?: MarkTone;
  className?: string;
}) {
  const isPrimary = tone === 'primary';

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center shadow-xs',
        MARK_SIZE_MAP[size],
        isPrimary
          ? 'bg-primary text-primary-foreground'
          : 'bg-white text-[#0F6B5B] ring-1 ring-white/25',
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn(
          size === 'xs' && 'h-3.5 w-3.5',
          size === 'sm' && 'h-4 w-4',
          size === 'md' && 'h-5 w-5',
          size === 'lg' && 'h-5.5 w-5.5'
        )}
      >
        <path
          d="M12 3.75L3 8.25L12 12.75L21 8.25L12 3.75Z"
          fill="currentColor"
        />
        <path
          d="M6.5 11.4V16C6.5 18.1 8.95 19.75 12 19.75C15.05 19.75 17.5 18.1 17.5 16V11.4L12 14.15L6.5 11.4Z"
          fill="currentColor"
          fillOpacity="0.9"
        />
        <rect
          x="19.25"
          y="9"
          width="1.75"
          height="6"
          rx="0.875"
          className={isPrimary ? 'fill-[var(--accent)]' : 'fill-[#1CA88A]'}
        />
      </svg>
    </span>
  );
}

/**
 * Complete Smart Campus lockup (mark + wordmark + optional subtitle).
 */
export function SmartCampusLogo({
  size = 'md',
  tone = 'primary',
  title = 'Smart Campus',
  subtitle,
  showText = true,
  className,
}: {
  size?: MarkSize;
  tone?: MarkTone;
  title?: string;
  subtitle?: string;
  showText?: boolean;
  className?: string;
}) {
  const isPrimary = tone === 'primary';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <SmartCampusMark size={size} tone={tone} />
      {showText && (
        <span className="flex flex-col leading-tight">
          <span
            className={cn(
              'font-semibold tracking-tight whitespace-nowrap',
              size === 'xs' && 'text-[14px]',
              size === 'sm' && 'text-[14px]',
              size === 'md' && 'text-[16px]',
              size === 'lg' && 'text-[18px]',
              isPrimary ? 'text-foreground' : 'text-white'
            )}
          >
            {title}
          </span>
          {subtitle && (
            <span
              className={cn(
                'text-[11px] font-medium whitespace-nowrap',
                isPrimary ? 'text-muted-foreground' : 'text-[#CFF5EA]/90'
              )}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
