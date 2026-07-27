import { ImpactLevel } from '@prisma/client';

export function calculateImpactLevel(
  affectedStudentsCount: number,
): ImpactLevel {
  if (affectedStudentsCount >= 151) return ImpactLevel.CRITICAL;
  if (affectedStudentsCount >= 51) return ImpactLevel.HIGH;
  if (affectedStudentsCount >= 11) return ImpactLevel.MEDIUM;
  return ImpactLevel.LOW;
}

export const IMPACT_LEVEL_RANK: Record<ImpactLevel, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
};

export type AffectedBreakdownRow = {
  building: string;
  floor: string | null;
  count: number;
  label: string;
};

export function buildAffectedBreakdown(
  impacts: Array<{ building: string | null; floor: string | null }>,
): AffectedBreakdownRow[] {
  const grouped = new Map<string, AffectedBreakdownRow>();

  for (const impact of impacts) {
    const building = impact.building?.trim() || 'Unknown Building';
    const floor = impact.floor?.trim() || null;
    const key = `${building}::${floor ?? ''}`;

    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }

    const label = floor ? `${building} Floor ${floor}` : building;
    grouped.set(key, { building, floor, count: 1, label });
  }

  return Array.from(grouped.values()).sort((a, b) => b.count - a.count);
}
