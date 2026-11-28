import type { IssueStatus, Priority } from '@prisma/client';
import type { IssueCategory } from '@/shared';
import { distanceMeters } from '@/app/api/issues/duplicates/distance';

export type PatternSeverity = 'WATCH' | 'CHRONIC' | 'CRITICAL_PATTERN';

export interface DetectorIssueInput {
  id: string;
  title: string;
  description: string;
  category: IssueCategory | string;
  status: IssueStatus | string;
  priority: Priority | string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  assignedDepartmentId?: string | null;
  assignedDepartment?: { id: string; name: string } | null;
  createdAt: Date | string;
}

export interface ChronicFaultAlert {
  fingerprintKey: string;
  title: string;
  assetLabel: string;
  category: string;
  locationSummary: string;
  latitude: number | null;
  longitude: number | null;
  departmentId: string | null;
  departmentName: string | null;
  occurrences: number;
  openCount: number;
  resolvedCount: number;
  windowDays: number;
  firstReportedAt: string;
  lastReportedAt: string;
  severity: PatternSeverity;
  suggestedIntervalDays: number;
  suggestedTitle: string;
  suggestedChecklist: string;
  sampleIssues: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    location: string;
    createdAt: string;
  }>;
}

interface DetectOptions {
  windowDays?: number;
  minOccurrences?: number;
  now?: Date;
}

const NON_ALPHANUMERIC_REGEX = /[^a-z0-9\s]/g;
const WHITESPACE_REGEX = /\s+/g;

const LOCATION_STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'in',
  'at',
  'of',
  'near',
  'by',
  'next',
  'to',
]);

const SUBJECT_STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'issue',
  'problem',
  'broken',
  'damaged',
  'not',
  'working',
  'fault',
  'failed',
  'failure',
  'need',
  'needs',
  'repair',
  'urgent',
  'again',
  'please',
  'fix',
]);

const ASSET_KEYWORDS: Array<{ term: string; canonical: string; label: string }> = [
  { term: 'air conditioner', canonical: 'ac', label: 'AC Unit' },
  { term: 'hvac', canonical: 'ac', label: 'HVAC / AC' },
  { term: 'ac', canonical: 'ac', label: 'AC Unit' },
  { term: 'streetlight', canonical: 'streetlight', label: 'Streetlight' },
  { term: 'street light', canonical: 'streetlight', label: 'Streetlight' },
  { term: 'projector', canonical: 'projector', label: 'Projector' },
  { term: 'elevator', canonical: 'elevator', label: 'Elevator' },
  { term: 'lift', canonical: 'elevator', label: 'Elevator' },
  { term: 'generator', canonical: 'generator', label: 'Generator' },
  { term: 'breaker', canonical: 'breaker', label: 'Circuit Breaker' },
  { term: 'transformer', canonical: 'transformer', label: 'Transformer' },
  { term: 'outlet', canonical: 'outlet', label: 'Power Outlet' },
  { term: 'socket', canonical: 'outlet', label: 'Power Socket' },
  { term: 'light', canonical: 'lighting', label: 'Lighting Fixture' },
  { term: 'lamp', canonical: 'lighting', label: 'Lighting Fixture' },
  { term: 'faucet', canonical: 'plumbing', label: 'Faucet / Valve' },
  { term: 'pipe', canonical: 'plumbing', label: 'Water Pipe' },
  { term: 'leak', canonical: 'leak', label: 'Water Leak' },
  { term: 'drain', canonical: 'drain', label: 'Drainage Line' },
  { term: 'toilet', canonical: 'restroom', label: 'Restroom Fixture' },
  { term: 'shower', canonical: 'plumbing', label: 'Shower / Plumbing' },
  { term: 'pump', canonical: 'pump', label: 'Water Pump' },
  { term: 'heater', canonical: 'heater', label: 'Water Heater' },
  { term: 'wifi', canonical: 'network', label: 'Wi-Fi Access Point' },
  { term: 'router', canonical: 'network', label: 'Network Router' },
  { term: 'lock', canonical: 'lock', label: 'Door Lock' },
  { term: 'door', canonical: 'door', label: 'Door Hardware' },
  { term: 'gate', canonical: 'gate', label: 'Gate / Access Control' },
  { term: 'fan', canonical: 'fan', label: 'Ventilation Fan' },
];

const CATEGORY_CHECKLIST_TEMPLATES: Record<string, string> = {
  ELECTRICITY:
    '1. Inspect breaker panel, wiring insulation, and voltage stability under load.\n2. Check thermal hotspots, loose terminals, and surge protection.\n3. Verify grounding and test continuous operation for 15 minutes.',
  WATER:
    '1. Pressure-test supply lines, joints, and shutoff valves for slow leaks.\n2. Clear sediment traps/drains and inspect seals or gaskets.\n3. Verify steady pressure recovery and moisture-free surroundings.',
  CLASSROOM:
    '1. Inspect mounted AV/electrical hardware, cables, and ventilation.\n2. Check furniture fasteners, hinges, and lighting stability.\n3. Run full functional check prior to next scheduled class.',
  DORMITORY:
    '1. Inspect shared utilities, fixtures, locks, and safety hardware in the wing.\n2. Replace worn consumables rather than temporary patching.\n3. Confirm normal operation with resident/warden spot check.',
  CAFETERIA:
    '1. Inspect kitchen/dining utilities, ventilation, and drainage traps.\n2. Verify electrical load safety and sanitary seal integrity.\n3. Document preventive sign-off with facility supervisor.',
  ENVIRONMENT:
    '1. Inspect outdoor lighting, drainage grates, and walkway surfaces.\n2. Trim/clear obstructions and tighten weatherproof enclosures.\n3. Verify dusk-to-dawn sensor or stormwater flow.',
  SECURITY:
    '1. Test access control locks, sensors, and backup power continuity.\n2. Inspect camera/lighting sightlines and mounting hardware.\n3. Confirm alarm/intercom telemetry with campus security.',
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(NON_ALPHANUMERIC_REGEX, ' ')
    .replace(WHITESPACE_REGEX, ' ')
    .trim();
}

function tokenize(value: string, stopWords: Set<string>): string[] {
  return normalizeText(value)
    .split(' ')
    .filter((token) => token.length >= 2 && !stopWords.has(token));
}

function jaccardOrMaxOverlap(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let matches = 0;
  for (const token of setA) {
    if (setB.has(token)) matches += 1;
  }
  return matches / Math.max(setA.size, setB.size);
}

function detectAssetMatch(text: string): { canonical: string; label: string } | null {
  const normalized = ` ${normalizeText(text)} `;
  for (const entry of ASSET_KEYWORDS) {
    if (normalized.includes(` ${entry.term} `)) {
      return { canonical: entry.canonical, label: entry.label };
    }
  }
  return null;
}

function slugify(value: string): string {
  return normalizeText(value).replaceAll(' ', '-').slice(0, 64) || 'general';
}

function formatCategoryName(category: string): string {
  return category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();
}

function computeSeverity(
  occurrences: number,
  resolvedCount: number,
  hasUrgentPriority: boolean
): PatternSeverity {
  if (occurrences >= 4 || (occurrences >= 3 && (hasUrgentPriority || resolvedCount >= 2))) {
    return 'CRITICAL_PATTERN';
  }
  if (occurrences >= 3 || resolvedCount >= 1) {
    return 'CHRONIC';
  }
  return 'WATCH';
}

export function isPreventiveMaintenanceIssue(title: string): boolean {
  return title.trim().toUpperCase().startsWith('[PM]');
}

/**
 * Groups recurring non-preventive, non-rejected issues within a rolling window
 * into chronic fault clusters ready for preventive scheduling suggestions.
 */
export function detectRecurringFaults(
  issues: DetectorIssueInput[],
  options: DetectOptions = {}
): ChronicFaultAlert[] {
  const windowDays = options.windowDays ?? 30;
  const minOccurrences = options.minOccurrences ?? 2;
  const now = options.now ?? new Date();
  const cutoffMs = now.getTime() - windowDays * 24 * 60 * 60 * 1000;

  const eligible = issues
    .filter((issue) => {
      if (issue.status === 'REJECTED') return false;
      if (isPreventiveMaintenanceIssue(issue.title)) return false;
      const createdMs = new Date(issue.createdAt).getTime();
      return Number.isFinite(createdMs) && createdMs >= cutoffMs && createdMs <= now.getTime();
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  interface Cluster {
    category: string;
    anchorLocationTokens: string[];
    anchorTitleTokens: string[];
    assetMatch: { canonical: string; label: string } | null;
    anchorLat: number | null;
    anchorLon: number | null;
    items: DetectorIssueInput[];
  }

  const clusters: Cluster[] = [];

  for (const issue of eligible) {
    const locTokens = tokenize(issue.location, LOCATION_STOP_WORDS);
    const titleTokens = tokenize(issue.title, SUBJECT_STOP_WORDS);
    const assetMatch = detectAssetMatch(`${issue.title} ${issue.description}`);
    const lat = typeof issue.latitude === 'number' ? issue.latitude : null;
    const lon = typeof issue.longitude === 'number' ? issue.longitude : null;

    let matchedCluster: Cluster | null = null;

    for (const cluster of clusters) {
      if (cluster.category !== issue.category) continue;

      const locScore = jaccardOrMaxOverlap(cluster.anchorLocationTokens, locTokens);
      const gpsDist = distanceMeters(cluster.anchorLat, cluster.anchorLon, lat, lon);
      const sameLocation = locScore >= 0.6 || (gpsDist !== null && gpsDist <= 60);

      if (!sameLocation) continue;

      const titleScore = jaccardOrMaxOverlap(cluster.anchorTitleTokens, titleTokens);
      const bothHaveAssets = Boolean(cluster.assetMatch && assetMatch);
      const sameAsset = bothHaveAssets
        ? cluster.assetMatch!.canonical === assetMatch!.canonical
        : true;

      if (!bothHaveAssets) {
        // When an asset keyword isn't detected on one side, still prevent unrelated symptoms from merging
        if (titleScore >= 0.3 || locScore >= 0.85) {
          matchedCluster = cluster;
          break;
        }
      } else if (sameAsset || titleScore >= 0.45) {
        matchedCluster = cluster;
        break;
      }
    }

    if (matchedCluster) {
      matchedCluster.items.push(issue);
      if (!matchedCluster.assetMatch && assetMatch) {
        matchedCluster.assetMatch = assetMatch;
      }
      if (matchedCluster.anchorLat === null && lat !== null && lon !== null) {
        matchedCluster.anchorLat = lat;
        matchedCluster.anchorLon = lon;
      }
    } else {
      clusters.push({
        category: issue.category,
        anchorLocationTokens: locTokens,
        anchorTitleTokens: titleTokens,
        assetMatch,
        anchorLat: lat,
        anchorLon: lon,
        items: [issue],
      });
    }
  }

  const alerts: ChronicFaultAlert[] = [];

  for (const cluster of clusters) {
    if (cluster.items.length < minOccurrences) continue;

    // Determine canonical location string (most frequent non-empty location label)
    const locationFreq = new Map<string, number>();
    let departmentId: string | null = null;
    let departmentName: string | null = null;
    let openCount = 0;
    let resolvedCount = 0;
    let hasUrgentPriority = false;

    for (const item of cluster.items) {
      const locKey = item.location.trim();
      if (locKey) {
        locationFreq.set(locKey, (locationFreq.get(locKey) ?? 0) + 1);
      }
      if (!departmentId && item.assignedDepartmentId) {
        departmentId = item.assignedDepartmentId;
      }
      if (!departmentName && item.assignedDepartment?.name) {
        departmentName = item.assignedDepartment.name;
      }
      if (item.status === 'RESOLVED') {
        resolvedCount += 1;
      } else {
        openCount += 1;
      }
      if (item.priority === 'CRITICAL' || item.priority === 'HIGH') {
        hasUrgentPriority = true;
      }
    }

    const locationSummary =
      Array.from(locationFreq.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ??
      cluster.items[0].location;

    const assetLabel =
      cluster.assetMatch?.label ?? `${formatCategoryName(cluster.category)} System`;
    const topicSlug =
      cluster.assetMatch?.canonical ??
      (cluster.anchorTitleTokens.slice(0, 2).join('-') || 'recurring');
    const locationSlug = slugify(cluster.anchorLocationTokens.join(' ') || locationSummary);
    const fingerprintKey = `${cluster.category}::${locationSlug}::${topicSlug}`;

    const severity = computeSeverity(cluster.items.length, resolvedCount, hasUrgentPriority);
    const suggestedIntervalDays = severity === 'CRITICAL_PATTERN' ? 14 : 30;

    const firstReportedAt = new Date(
      cluster.items[cluster.items.length - 1].createdAt
    ).toISOString();
    const lastReportedAt = new Date(cluster.items[0].createdAt).toISOString();

    const baseChecklist =
      CATEGORY_CHECKLIST_TEMPLATES[cluster.category] ??
      '1. Perform full root-cause inspection of recurring component.\n2. Replace worn/failing parts proactively.\n3. Test stability under normal load.';

    const suggestedChecklist =
      `Preventive checkup triggered by ${cluster.items.length} recurring ${formatCategoryName(cluster.category)} reports at ${locationSummary} within ${windowDays} days.\n\nChecklist:\n${baseChecklist}`;

    alerts.push({
      fingerprintKey,
      title: `${locationSummary} — ${assetLabel}`,
      assetLabel,
      category: cluster.category,
      locationSummary,
      latitude: cluster.anchorLat,
      longitude: cluster.anchorLon,
      departmentId,
      departmentName,
      occurrences: cluster.items.length,
      openCount,
      resolvedCount,
      windowDays,
      firstReportedAt,
      lastReportedAt,
      severity,
      suggestedIntervalDays,
      suggestedTitle: `[PM] ${assetLabel} inspection — ${locationSummary}`,
      suggestedChecklist,
      sampleIssues: cluster.items.slice(0, 5).map((item) => ({
        id: item.id,
        title: item.title,
        status: item.status,
        priority: item.priority,
        location: item.location,
        createdAt: new Date(item.createdAt).toISOString(),
      })),
    });
  }

  const severityRank: Record<PatternSeverity, number> = {
    CRITICAL_PATTERN: 0,
    CHRONIC: 1,
    WATCH: 2,
  };

  return alerts.sort((a, b) => {
    if (severityRank[a.severity] !== severityRank[b.severity]) {
      return severityRank[a.severity] - severityRank[b.severity];
    }
    if (b.occurrences !== a.occurrences) {
      return b.occurrences - a.occurrences;
    }
    return new Date(b.lastReportedAt).getTime() - new Date(a.lastReportedAt).getTime();
  });
}
