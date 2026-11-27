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

function getZoneVariants(zone: string): string[] {
  const lower = zone.trim().toLowerCase();
  if (!lower) return [];
  const aliases = ZONE_ALIASES[lower] ?? [];
  return [lower, ...aliases];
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

  for (const variant of variants) {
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
  return variants.some((variant) => haystack.includes(variant));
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
