import { cn } from '@/lib/utils';
import type { ImpactLevel } from '@smart-campus/shared';

export const ISSUE_CATEGORY_EMOJI: Record<string, string> = {
  DORMITORY: '🏠',
  WATER: '🚰',
  ELECTRICITY: '⚡',
  CLASSROOM: '📚',
  CAFETERIA: '🍽️',
  ENVIRONMENT: '🌿',
  SECURITY: '🔒',
};

export const IMPACT_LEVEL_CONFIG: Record<
  ImpactLevel,
  { label: string; className: string }
> = {
  LOW: {
    label: 'Low',
    className:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  },
  MEDIUM: {
    label: 'Medium',
    className:
      'border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400',
  },
  HIGH: {
    label: 'High',
    className: 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400',
  },
  CRITICAL: {
    label: 'Critical',
    className: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400',
  },
};

export type ImpactIndicatorProps = {
  affectedStudentsCount: number;
  supportVotesCount: number;
  impactLevel: ImpactLevel;
  variant?: 'full' | 'compact';
  className?: string;
};

export function ImpactLevelBadge({
  impactLevel,
  className,
}: {
  impactLevel: ImpactLevel;
  className?: string;
}) {
  const config = IMPACT_LEVEL_CONFIG[impactLevel] ?? IMPACT_LEVEL_CONFIG.LOW;

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-[12px] font-semibold',
        config.className,
        className
      )}
    >
      🔥 Impact Level: {config.label}
    </span>
  );
}

export function ImpactIndicator({
  affectedStudentsCount,
  supportVotesCount,
  impactLevel,
  variant = 'full',
  className,
}: ImpactIndicatorProps) {
  if (variant === 'compact') {
    return (
      <div className={cn('flex flex-wrap items-center gap-2', className)}>
        {affectedStudentsCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-1 text-[12px] font-semibold text-foreground">
            🙋 {affectedStudentsCount.toLocaleString()}
          </span>
        )}
        <ImpactLevelBadge impactLevel={impactLevel} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm',
        className
      )}
    >
      <div className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
        <span>🙋</span>
        <span>Affected Students:</span>
        <span className="text-lg font-bold">{affectedStudentsCount.toLocaleString()}</span>
      </div>
      <div className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
        <span>👍</span>
        <span>Support Votes:</span>
        <span className="text-lg font-bold">{supportVotesCount.toLocaleString()}</span>
      </div>
      <ImpactLevelBadge impactLevel={impactLevel} />
    </div>
  );
}

/** Compact list badge for issue cards */
export function ImpactSummaryBadge({
  affectedStudentsCount,
  impactLevel,
  className,
}: {
  affectedStudentsCount: number;
  impactLevel: ImpactLevel;
  className?: string;
}) {
  if (affectedStudentsCount <= 0) return null;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold',
        IMPACT_LEVEL_CONFIG[impactLevel]?.className,
        className
      )}
    >
      🙋 {affectedStudentsCount.toLocaleString()} affected
    </span>
  );
}
