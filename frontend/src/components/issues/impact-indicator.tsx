import { cn } from '@/lib/utils';
import { IMPACT_LEVEL_STYLES } from '@/lib/design-system';
import type { ImpactLevel } from '@smart-campus/shared';

export { ISSUE_CATEGORY_EMOJI } from '@/lib/design-system';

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
  const config = IMPACT_LEVEL_STYLES[impactLevel] ?? IMPACT_LEVEL_STYLES.LOW;

  return (
    <span
      role="status"
      aria-label={`Impact level: ${config.label}`}
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-[12px] font-semibold',
        config.bg,
        config.text,
        config.border,
        className
      )}
    >
      🔥 {config.label}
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
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-1 text-[12px] font-semibold text-foreground">
          🙋 {affectedStudentsCount.toLocaleString()}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-1 text-[12px] font-semibold text-foreground">
          👍 {supportVotesCount.toLocaleString()}
        </span>
        <ImpactLevelBadge impactLevel={impactLevel} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'space-y-3 rounded-xl border border-border bg-card p-5 shadow-card',
        className
      )}
    >
      <ImpactLevelBadge impactLevel={impactLevel} className="text-[13px]" />
      <div className="flex items-center gap-2 text-[14px] font-medium text-foreground">
        <span aria-hidden="true">🙋</span>
        <span>Affected Students:</span>
        <span className="text-lg font-bold">{affectedStudentsCount.toLocaleString()}</span>
      </div>
      <div className="flex items-center gap-2 text-[14px] font-medium text-foreground">
        <span aria-hidden="true">👍</span>
        <span>Support Votes:</span>
        <span className="text-lg font-bold">{supportVotesCount.toLocaleString()}</span>
      </div>
    </div>
  );
}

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

  const config = IMPACT_LEVEL_STYLES[impactLevel] ?? IMPACT_LEVEL_STYLES.LOW;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold',
        config.bg,
        config.text,
        config.border,
        className
      )}
    >
      🙋 {affectedStudentsCount.toLocaleString()} affected
    </span>
  );
}
