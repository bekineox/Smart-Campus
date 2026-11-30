import { MAX_SAVED_CAMPUS_ZONES, type IssueBlockerInfo } from '@/shared';
import { parseLocationHierarchy } from '@/features/issues/utils/field-route';

export const CAMPUS_ZONE_PRESETS: string[] = [
  'Dormitory Block A',
  'Dormitory Block B',
  'Science Building',
  'Main Library',
  'Central Cafeteria',
  'Lecture Hall Complex',
  'Campus Grounds / Gate',
  'Gate 3 Entrance',
  'Administration Gate',
  'Utility Plant',
];

const ZONE_ALIASES: Record<string, string[]> = {
  'dormitory block a': ['dorm a', 'dormitory a', 'block a'],
  'dormitory block b': ['dorm b', 'dormitory b', 'block b'],
  'main library': ['library'],
  'central cafeteria': ['cafeteria', 'dining hall'],
  'campus grounds / gate': ['gate 3', 'campus grounds', 'main gate'],
  'gate 3 entrance': ['gate 3'],
};

export function dedupeSavedZones(
  zones: string[],
  max: number = MAX_SAVED_CAMPUS_ZONES
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of zones) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= max) break;
  }

  return result;
}

/**
 * Returns the canonical zone name along with known aliases (trimmed, case-insensitively deduplicated)
 * so both client-side filters and server-side Prisma queries match building aliases consistently.
 */
export function getZoneVariants(zone: string): string[] {
  const trimmed = zone.trim();
  if (!trimmed) return [];

  const lower = trimmed.toLowerCase();
  const variants: string[] = [trimmed];
  const seen = new Set<string>([lower]);

  const addVariant = (candidate: string) => {
    const key = candidate.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    variants.push(key);
  };

  if (ZONE_ALIASES[lower]) {
    for (const alias of ZONE_ALIASES[lower]) {
      addVariant(alias);
    }
    return variants;
  }

  for (const [canonical, aliases] of Object.entries(ZONE_ALIASES)) {
    if (aliases.includes(lower)) {
      addVariant(canonical);
      for (const alias of aliases) {
        addVariant(alias);
      }
    }
  }

  return variants;
}

/**
 * Builds a Prisma-compatible case-insensitive `location` filter matching any
 * canonical zone name or alias across the provided zones.
 */
export function buildZonesLocationWhere(zones: string[]) {
  const variants: string[] = [];
  const seen = new Set<string>();

  for (const zone of zones) {
    for (const rawVariant of getZoneVariants(zone)) {
      const clean = rawVariant.trim();
      const key = clean.toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      variants.push(clean);
    }
  }

  if (variants.length === 0) return undefined;
  if (variants.length === 1) {
    return {
      location: { contains: variants[0], mode: 'insensitive' as const },
    };
  }
  return {
    OR: variants.map((variant) => ({
      location: { contains: variant, mode: 'insensitive' as const },
    })),
  };
}

/**
 * Matches a location string (e.g. "Dorm B, Room 204") against a saved campus zone
 * (e.g. "Dormitory Block B") using parsed building hierarchy and aliases.
 */
export function doesLocationMatchZone(location: string, zone: string): boolean {
  const cleanZone = zone.trim();
  if (!cleanZone || !location.trim()) return false;

  const parsed = parseLocationHierarchy(location);
  const buildingLower = parsed.buildingKey;
  const fullLower = location.toLowerCase();
  const variants = getZoneVariants(cleanZone);

  for (const rawVariant of variants) {
    const variant = rawVariant.toLowerCase();
    if (
      buildingLower === variant ||
      buildingLower.includes(variant) ||
      variant.includes(buildingLower) ||
      fullLower.startsWith(variant) ||
      fullLower.includes(variant)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Checks if a Campus Advisory title/message mentions any of the student's saved buildings
 * (or is a campus-wide EMERGENCY advisory).
 */
export function isAdvisoryRelevantToZone(
  advisory: { title: string; message: string; severity?: string },
  zone: string
): boolean {
  const haystack = `${advisory.title} ${advisory.message}`.toLowerCase();
  const variants = getZoneVariants(zone);
  return variants.some((variant) => haystack.includes(variant.toLowerCase()));
}

export interface BuildingWatchFault {
  id: string;
  title: string;
  category: string;
  status: string;
  priority: string;
  location: string;
  floorLabel: string | null;
  roomLabel: string | null;
  floorRoomLabel: string;
  affectedStudentsCount: number;
  supportVotesCount: number;
  isAffected: boolean;
  hasUpvoted: boolean;
  createdAt: string;
  updatedAt: string;
  blocker: IssueBlockerInfo | null;
}

export interface BuildingWatchPreventive {
  id: string;
  title: string;
  category: string;
  location: string;
  nextDueAt: string;
  intervalDays: number;
}

export interface BuildingWatchAdvisory {
  id: string;
  title: string;
  message: string;
  severity: 'INFO' | 'MAINTENANCE' | 'EMERGENCY';
  expiresAt: string | null;
  createdAt: string;
}

export interface BuildingWatchVerifiedFix {
  id: string;
  title: string;
  category: string;
  location: string;
  updatedAt: string;
  rating: number | null;
  afterImageUrl: string | null;
}

export interface BuildingWatchEntry {
  zone: string;
  openFaults: BuildingWatchFault[];
  preventiveCheckups: BuildingWatchPreventive[];
  advisories: BuildingWatchAdvisory[];
  verifiedFixes: BuildingWatchVerifiedFix[];
  summary: {
    openCount: number;
    blockedCount: number;
    criticalHighCount: number;
    preventiveCount: number;
    advisoryCount: number;
    verifiedCount: number;
  };
}

export interface StudentBuildingWatchResponse {
  savedZones: string[];
  availableZones: string[];
  buildings: BuildingWatchEntry[];
  highlightedAdvisories: Array<BuildingWatchAdvisory & { matchedZones: string[] }>;
}
