'use client';

import { useId, type ReactNode } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type NextActionHeroTone = 'critical' | 'warning' | 'accent' | 'clear';

export interface NextActionHeroAction {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
}

export interface NextActionHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tone?: NextActionHeroTone;
  primaryAction: NextActionHeroAction;
  secondaryAction?: NextActionHeroAction;
  meta?: ReactNode;
  footnote?: ReactNode;
  isLoading?: boolean;
  className?: string;
}

const TONE_STYLES: Record<
  NextActionHeroTone,
  { section: string; icon: string; eyebrow: string }
> = {
  critical: {
    section: 'elevation-primary border-[var(--color-status-critical-border)]',
    icon:
      'bg-[var(--color-status-critical)] text-[var(--color-status-critical-fg)]',
    eyebrow: 'text-[var(--color-status-critical-fg)]',
  },
  warning: {
    section: 'elevation-primary border-amber-500/25',
    icon: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
    eyebrow: 'text-amber-700 dark:text-amber-300',
  },
  accent: {
    section: 'elevation-primary',
    icon: 'bg-primary text-primary-foreground',
    eyebrow: 'text-muted-foreground',
  },
  clear: {
    section: 'elevation-primary',
    icon:
      'bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]',
    eyebrow: 'text-[var(--color-status-resolved-fg)]',
  },
};

function HeroActionButton({
  action,
  variant,
}: {
  action: NextActionHeroAction;
  variant: 'default' | 'outline';
}) {
  const Icon = action.icon;
  const content = (
    <>
      {action.loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-4 w-4" aria-hidden="true" />
      ) : null}
      {action.label}
    </>
  );

  if (action.href) {
    return (
      <ButtonLink
        href={action.href}
        size="lg"
        variant={variant}
        className="w-full sm:w-auto"
      >
        {content}
      </ButtonLink>
    );
  }

  return (
    <Button
      type="button"
      size="lg"
      variant={variant}
      disabled={action.disabled || action.loading}
      onClick={action.onClick}
      className="w-full sm:w-auto"
    >
      {content}
    </Button>
  );
}

/**
 * Single prominent "what should I do next?" card placed at the top of a role
 * dashboard. Secondary widgets stay behind DashboardSectionTabs so the primary
 * action is unambiguous on every viewport.
 */
export function NextActionHero({
  eyebrow,
  title,
  description,
  icon: Icon,
  tone = 'accent',
  primaryAction,
  secondaryAction,
  meta,
  footnote,
  isLoading = false,
  className,
}: NextActionHeroProps) {
  const generatedId = useId();
  const headingId = `${generatedId}-next-action-heading`;
  const styles = TONE_STYLES[tone];

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'rounded-[22px] p-4 sm:p-5',
        styles.section,
        className
      )}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <div
            className={cn(
              'mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
              styles.icon
            )}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <p
              className={cn(
                'text-[11.5px] font-semibold uppercase tracking-wider',
                styles.eyebrow
              )}
            >
              {eyebrow}
            </p>

            {isLoading ? (
              <>
                <h2 id={headingId} className="sr-only">
                  {eyebrow}
                </h2>
                <div className="space-y-2 pt-0.5" aria-hidden="true">
                  <div className="h-5 w-64 max-w-full animate-pulse rounded bg-muted" />
                  <div className="h-3.5 w-full max-w-xl animate-pulse rounded bg-muted" />
                </div>
              </>
            ) : (
              <>
                <h2
                  id={headingId}
                  className="text-[17px] font-semibold leading-snug tracking-tight text-foreground break-words sm:text-[19px]"
                >
                  {title}
                </h2>
                <p className="max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
                  {description}
                </p>
                {meta && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1.5">{meta}</div>
                )}
              </>
            )}
          </div>
        </div>

        {!isLoading && (
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:shrink-0">
            <HeroActionButton action={primaryAction} variant="default" />
            {secondaryAction && (
              <HeroActionButton action={secondaryAction} variant="outline" />
            )}
          </div>
        )}
      </div>

      {!isLoading && footnote && (
        <div className="mt-3 border-t border-current/10 pt-2.5 text-[12px] text-muted-foreground">
          {footnote}
        </div>
      )}
    </section>
  );
}
