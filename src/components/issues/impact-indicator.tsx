import { cn } from '@/lib/utils';
import { IMPACT_LEVEL_STYLES } from '@/lib/design-system';
import type { ImpactLevel } from '@/shared';

const numberFormatter = new Intl.NumberFormat(undefined);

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
      🙋 {numberFormatter.format(affectedStudentsCount)} affected
    </span>
  );
}
