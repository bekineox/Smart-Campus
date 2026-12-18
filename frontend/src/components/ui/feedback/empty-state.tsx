import * as React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps extends Omit<React.ComponentProps<'div'>, 'action'> {
  icon?: LucideIcon;
  title: string;
  description?: string;
  /**
   * Primary next step — required so every empty state offers a clear action
   * ("Report an issue", "Clear filters", "View all tickets") instead of only
   * an icon, title, and description.
   */
  action: React.ReactNode;
}

export function EmptyState({
  className,
  icon: Icon,
  title,
  description,
  action,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'mica-surface elevation-primary architectural-grid relative flex flex-col items-center justify-center rounded-lg px-6 py-14 text-center',
        className
      )}
      {...props}
    >
      {Icon && (
        <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card shadow-[inset_0_1px_0_var(--specular-edge)]">
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
      )}
      <h3 className="text-[15px] font-semibold tracking-tight text-foreground">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted-foreground">{description}</p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>
    </div>
  );
}
