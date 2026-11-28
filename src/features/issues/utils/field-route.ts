import type { IssueLike } from '@/lib/design-system';
import { formatCategoryLabel, toCategoryKey } from '@/features/issues/utils/categories';
import { getSlaInfo, type SlaInfo, type SlaTargetHoursMap } from '@/features/issues/utils/sla';

export type RouteIssueInput = IssueLike & {
  assignedStaffId?: string | null;
  assignedStaff?: { id?: string; name?: string | null; email?: string | null } | null;
  helpers?: Array<{ userId: string; user?: { id?: string; name?: string | null } | null }>;
};

export interface ParsedLocationHierarchy {
  raw: string;
  building: string;
  buildingKey: string;
  floor: string | null;
  floorKey: string;
  floorOrder: number;
  room: string | null;
  roomOrder: number;
  assetTag: string | null;
  floorRoomLabel: string;
}

export interface RouteStopItem<T extends RouteIssueInput = RouteIssueInput> {
  issue: T;
  parsedLocation: ParsedLocationHierarchy;
  sla: SlaInfo;
}

export interface BuildingFloorGroup<T extends RouteIssueInput = RouteIssueInput> {
  floorKey: string;
  floorLabel: string;
  floorOrder: number;
  stops: RouteStopItem<T>[];
}

export interface BuildingRouteCluster<T extends RouteIssueInput = RouteIssueInput> {
  buildingKey: string;
  buildingName: string;
  stops: RouteStopItem<T>[];
  floors: BuildingFloorGroup<T>[];
  totalCount: number;
  openCount: number;
  overdueCount: number;
  dueSoonCount: number;
  criticalCount: number;
  assignedCount: number;
  inProgressCount: number;
  worstSlaState: SlaInfo['state'];
  earliestDueAt: Date | null;
  earliestDueLabel: string | null;
  categories: string[];
  coordinates: { latitude: number; longitude: number } | null;
}

export interface CategoryToolMeta {
  label: string;
  toolHint: string;
}

const KNOWN_CAMPUS_BUILDINGS = [
  'Campus Grounds / Gate',
  'Lecture Hall Complex',
  'Dormitory Block A',
  'Dormitory Block B',
  'Central Cafeteria',
  'Administration Gate',
  'Science Building',
  'Gate 3 Entrance',
  'Main Library',
  'Utility Plant',
];

const CATEGORY_TOOL_META: Record<string, CategoryToolMeta> = {
  ELECTRICITY: {
    label: 'Electricity',
    toolHint: 'Multimeter, PPE & breaker kit',
  },
  WATER: {
    label: 'Water',
    toolHint: 'Pipe wrench, seals & shutoff key',
  },
  DORMITORY: {
    label: 'Dormitory',
    toolHint: 'Lock, hinge & fixture kit',
  },
  CLASSROOM: {
    label: 'Classroom',
    toolHint: 'AV tester, cables & driver kit',
  },
  CAFETERIA: {
    label: 'Cafeteria',
    toolHint: 'Kitchen utility & thermal kit',
  },
  ENVIRONMENT: {
    label: 'Environment',
    toolHint: 'Outdoor lighting & grounds kit',
  },
  SECURITY: {
    label: 'Security',
    toolHint: 'Access reader & lock kit',
  },
};

const SLA_URGENCY_RANK: Record<SlaInfo['state'], number> = {
  overdue: 0,
  'due-soon': 1,
  'on-track': 2,
  verification: 3,
  resolved: 4,
  rejected: 5,
};

const PRIORITY_RANK: Record<string, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

function inferDynamicToolHint(normalizedKey: string): string {
  if (/IT|TECH|NET|WIFI|COMPUTER|SOFTWARE|AUDIO|VISUAL/.test(normalizedKey)) {
    return 'Laptop, Ethernet tester & driver kit';
  }
  if (/HVAC|AC|AIR|COOL|HEAT|VENT|THERM/.test(normalizedKey)) {
    return 'Digital thermometer, gauges & filter kit';
  }
  if (/PLUMB|DRAIN|SEWER|SANITATION/.test(normalizedKey)) {
    return 'Pipe wrench, seals & shutoff key';
  }
  if (/POWER|SOLAR|GEN|GRID/.test(normalizedKey)) {
    return 'Multimeter, PPE & breaker kit';
  }
  if (/FLEET|TRANSPORT|SHUTTLE|BUS|GATE|ACCESS/.test(normalizedKey)) {
    return 'Safety vest, access tester & diagnostic kit';
  }
  if (/CLEAN|JANITOR|CUSTOD|GROUNDS|LANDSCAPE/.test(normalizedKey)) {
    return 'Protective gloves, sanitation & utility kit';
  }
  return 'Standard inspection & service kit';
}

export function getCategoryToolMeta(
  category?: string,
  customLabels?: Record<string, string>
): CategoryToolMeta {
  const key = toCategoryKey(category ?? '');
  const explicitLabel = key ? customLabels?.[key] : undefined;
  const preset = key ? CATEGORY_TOOL_META[key] : undefined;
  if (preset) {
    return explicitLabel ? { ...preset, label: explicitLabel } : preset;
  }

  return {
    label: explicitLabel || (category ? formatCategoryLabel(category) : 'Facility'),
    toolHint: inferDynamicToolHint(key),
  };
}

function extractFloorFromSegment(segment: string): {
  floor: string;
  floorOrder: number;
  remainder: string | null;
} | null {
  const trimmed = segment.trim();
  if (!trimmed) return null;

  // Basement: Basement, B1, B2
  const basementMatch = trimmed.match(/\b(basement|sub[-\s]?level|b(\d+))\b/i);
  if (basementMatch) {
    const level = basementMatch[2] ? -parseInt(basementMatch[2], 10) : -1;
    const floor = basementMatch[0].trim();
    const remainder = trimmed.replace(basementMatch[0], '').replace(/^[\s,/-]+|[\s,/-]+$/g, '').trim();
    return {
      floor: floor.toUpperCase().startsWith('B') ? floor.toUpperCase() : 'Basement',
      floorOrder: level,
      remainder: remainder || null,
    };
  }

  // Ground Floor
  const groundMatch = trimmed.match(/\b(ground(?:\s+floor)?|g\s*floor|gf|floor\s*0|0f)\b/i);
  if (groundMatch) {
    const remainder = trimmed.replace(groundMatch[0], '').replace(/^[\s,/-]+|[\s,/-]+$/g, '').trim();
    return {
      floor: 'Ground Floor',
      floorOrder: 0,
      remainder: remainder || null,
    };
  }

  // Ordinal floor: "2nd Floor", "3rd Fl", "1st Level"
  const ordinalMatch = trimmed.match(/\b(\d+)(?:st|nd|rd|th)\s*(?:floor|flr|fl|level)\b/i);
  if (ordinalMatch) {
    const num = parseInt(ordinalMatch[1], 10);
    const floor = ordinalMatch[0].replace(/\s+/g, ' ').trim();
    const remainder = trimmed.replace(ordinalMatch[0], '').replace(/^[\s,/-]+|[\s,/-]+$/g, '').trim();
    return {
      floor,
      floorOrder: Number.isFinite(num) ? num : 999,
      remainder: remainder || null,
    };
  }

  // "Floor 2", "Level 3", "Fl 2"
  const prefixFloorMatch = trimmed.match(/\b(?:floor|flr|fl|level)\s*(\d+)\b/i);
  if (prefixFloorMatch) {
    const num = parseInt(prefixFloorMatch[1], 10);
    const floor = `Floor ${num}`;
    const remainder = trimmed.replace(prefixFloorMatch[0], '').replace(/^[\s,/-]+|[\s,/-]+$/g, '').trim();
    return {
      floor,
      floorOrder: Number.isFinite(num) ? num : 999,
      remainder: remainder || null,
    };
  }

  // Shorthand "2F", "3F", "F2"
  const shortMatch = trimmed.match(/\b(?:(\d+)\s*f|f\s*(\d+))\b/i);
  if (shortMatch) {
    const numStr = shortMatch[1] || shortMatch[2];
    const num = parseInt(numStr, 10);
    const floor = `Floor ${num}`;
    const remainder = trimmed.replace(shortMatch[0], '').replace(/^[\s,/-]+|[\s,/-]+$/g, '').trim();
    return {
      floor,
      floorOrder: Number.isFinite(num) ? num : 999,
      remainder: remainder || null,
    };
  }

  // Roof / Rooftop
  const roofMatch = trimmed.match(/\b(rooftop|roof|attic)\b/i);
  if (roofMatch) {
    const remainder = trimmed.replace(roofMatch[0], '').replace(/^[\s,/-]+|[\s,/-]+$/g, '').trim();
    return {
      floor: 'Rooftop',
      floorOrder: 99,
      remainder: remainder || null,
    };
  }

  return null;
}

function extractNumericOrder(value: string | null): number {
  if (!value) return 9999;
  const match = value.match(/\d+/);
  if (!match) return 9999;
  const parsed = parseInt(match[0], 10);
  return Number.isFinite(parsed) ? parsed : 9999;
}

/**
 * Parses free-form campus location strings (e.g. "Science Building, 2nd Floor, Lab 204")
 * into Building -> Floor -> Room hierarchy for field routing.
 */
export function parseLocationHierarchy(
  rawLocation?: string | null,
  extraKnownBuildings?: string[]
): ParsedLocationHierarchy {
  const raw = (rawLocation ?? '').trim();
  if (!raw) {
    return {
      raw: '',
      building: 'Unspecified Building',
      buildingKey: 'unspecified building',
      floor: null,
      floorKey: '__general__',
      floorOrder: 999,
      room: null,
      roomOrder: 9999,
      assetTag: null,
      floorRoomLabel: 'General Area',
    };
  }

  // Extract optional trailing asset tag e.g. [ASSET-DORMA-2F]
  let assetTag: string | null = null;
  const assetMatch = raw.match(/\[([^\]]+)\]\s*$/);
  const cleaned = assetMatch ? raw.slice(0, assetMatch.index).trim() : raw;
  if (assetMatch) {
    assetTag = assetMatch[1].trim();
  }

  let building = '';
  let remainderText = '';

  const buildingCandidates = extraKnownBuildings?.length
    ? Array.from(new Set([...extraKnownBuildings, ...KNOWN_CAMPUS_BUILDINGS])).sort(
        (a, b) => b.length - a.length
      )
    : KNOWN_CAMPUS_BUILDINGS;

  const matchedKnown = buildingCandidates.find((b) => {
    if (!cleaned.toLowerCase().startsWith(b.toLowerCase())) return false;
    const tail = cleaned.slice(b.length);
    return tail === '' || /^[\s,\-—–;]/.test(tail);
  });

  if (matchedKnown) {
    const afterPrefix = cleaned.slice(matchedKnown.length);
    building = matchedKnown;
    remainderText = afterPrefix.replace(/^[,\-—–;\s]+/, '').trim();
  }

  if (!building) {
    const segments = cleaned
      .split(/\s*(?:,|;|—|–|\s-\s)\s*/)
      .map((s) => s.trim())
      .filter(Boolean);

    building = segments[0] ?? 'Unspecified Building';
    remainderText = segments.slice(1).join(', ');
  }

  const subSegments = remainderText
    ? remainderText
        .split(/\s*(?:,|;|—|–|\s-\s)\s*/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  let floor: string | null = null;
  let floorOrder = 999;
  const roomParts: string[] = [];

  for (const seg of subSegments) {
    if (!floor) {
      const detected = extractFloorFromSegment(seg);
      if (detected) {
        floor = detected.floor;
        floorOrder = detected.floorOrder;
        if (detected.remainder) {
          roomParts.push(detected.remainder);
        }
        continue;
      }
    }
    roomParts.push(seg);
  }

  const room = roomParts.length > 0 ? roomParts.join(', ') : null;
  const floorKey = floor ? floor.toLowerCase() : '__general__';
  const roomOrder = extractNumericOrder(room);

  const floorRoomParts: string[] = [];
  if (floor) floorRoomParts.push(floor);
  if (room) floorRoomParts.push(room);
  const floorRoomLabel = floorRoomParts.length > 0 ? floorRoomParts.join(' · ') : 'General Area';

  return {
    raw,
    building,
    buildingKey: building.toLowerCase(),
    floor,
    floorKey,
    floorOrder,
    room,
    roomOrder,
    assetTag,
    floorRoomLabel,
  };
}

function isIssueActiveStatus(status: string): boolean {
  return status !== 'RESOLVED' && status !== 'REJECTED';
}

function getPriorityRank(priority?: string): number {
  return PRIORITY_RANK[(priority ?? 'MEDIUM').toUpperCase()] ?? 2;
}

/**
 * Clusters tickets by Building -> Floor / Room and orders building stops
 * by SLA urgency, priority, and earliest due time.
 */
export function buildBuildingFieldRoutes<T extends RouteIssueInput>(
  issues: T[],
  options?: {
    activeOnly?: boolean;
    slaTargets?: SlaTargetHoursMap | null;
    knownBuildings?: string[];
  }
): BuildingRouteCluster<T>[] {
  const activeOnly = options?.activeOnly ?? false;
  const slaTargets = options?.slaTargets ?? null;
  const knownBuildings = options?.knownBuildings;

  const source = activeOnly
    ? issues.filter((i) => isIssueActiveStatus(i.status))
    : issues;

  const buildingMap = new Map<
    string,
    {
      buildingName: string;
      stops: RouteStopItem<T>[];
    }
  >();

  for (const issue of source) {
    const parsedLocation = parseLocationHierarchy(issue.location, knownBuildings);
    const sla = getSlaInfo(
      {
        status: issue.status,
        priority: issue.priority,
        createdAt: issue.createdAt,
        updatedAt: issue.updatedAt,
      },
      slaTargets
    );

    const existing = buildingMap.get(parsedLocation.buildingKey);
    const stop: RouteStopItem<T> = { issue, parsedLocation, sla };

    if (existing) {
      existing.stops.push(stop);
      // Prefer capitalized building name over all-lowercase if encountered
      if (
        existing.buildingName === existing.buildingName.toLowerCase() &&
        parsedLocation.building !== parsedLocation.building.toLowerCase()
      ) {
        existing.buildingName = parsedLocation.building;
      }
    } else {
      buildingMap.set(parsedLocation.buildingKey, {
        buildingName: parsedLocation.building,
        stops: [stop],
      });
    }
  }

  const clusters: BuildingRouteCluster<T>[] = [];

  for (const [buildingKey, group] of buildingMap.entries()) {
    // Group stops within building by Floor
    const floorMap = new Map<string, BuildingFloorGroup<T>>();

    for (const stop of group.stops) {
      const floorKey = stop.parsedLocation.floorKey;
      const existingFloor = floorMap.get(floorKey);
      if (existingFloor) {
        existingFloor.stops.push(stop);
      } else {
        floorMap.set(floorKey, {
          floorKey,
          floorLabel: stop.parsedLocation.floor ?? 'General Area',
          floorOrder: stop.parsedLocation.floorOrder,
          stops: [stop],
        });
      }
    }

    // Sort stops within each floor: room order -> SLA urgency -> priority -> earliest due
    const floors = Array.from(floorMap.values()).sort((a, b) => {
      if (a.floorOrder !== b.floorOrder) return a.floorOrder - b.floorOrder;
      return a.floorLabel.localeCompare(b.floorLabel);
    });

    for (const floorGroup of floors) {
      floorGroup.stops.sort((a, b) => {
        if (a.parsedLocation.roomOrder !== b.parsedLocation.roomOrder) {
          return a.parsedLocation.roomOrder - b.parsedLocation.roomOrder;
        }
        const slaDiff = SLA_URGENCY_RANK[a.sla.state] - SLA_URGENCY_RANK[b.sla.state];
        if (slaDiff !== 0) return slaDiff;
        const prioDiff = getPriorityRank(a.issue.priority) - getPriorityRank(b.issue.priority);
        if (prioDiff !== 0) return prioDiff;
        return a.sla.dueAt.getTime() - b.sla.dueAt.getTime();
      });
    }

    const sortedStops = floors.flatMap((f) => f.stops);

    let openCount = 0;
    let overdueCount = 0;
    let dueSoonCount = 0;
    let criticalCount = 0;
    let assignedCount = 0;
    let inProgressCount = 0;
    let worstSlaState: SlaInfo['state'] = sortedStops[0]?.sla.state ?? 'on-track';
    let earliestDue: { date: Date; label: string } | null = null;
    const categorySet = new Set<string>();
    let coordinates: { latitude: number; longitude: number } | null = null;

    for (const stop of sortedStops) {
      const { issue, sla } = stop;
      const active = isIssueActiveStatus(issue.status);
      if (active) openCount += 1;
      if (sla.state === 'overdue') overdueCount += 1;
      if (sla.state === 'due-soon') dueSoonCount += 1;
      if ((issue.priority ?? '').toUpperCase() === 'CRITICAL' && active) criticalCount += 1;
      if (issue.status === 'ASSIGNED') assignedCount += 1;
      if (issue.status === 'IN_PROGRESS') inProgressCount += 1;

      if (SLA_URGENCY_RANK[sla.state] < SLA_URGENCY_RANK[worstSlaState]) {
        worstSlaState = sla.state;
      }

      if (active && sla.state !== 'verification') {
        if (!earliestDue || sla.dueAt.getTime() < earliestDue.date.getTime()) {
          earliestDue = { date: sla.dueAt, label: sla.dueLabel };
        }
      }

      if (issue.category) {
        categorySet.add(issue.category);
      }

      if (
        !coordinates &&
        typeof issue.latitude === 'number' &&
        typeof issue.longitude === 'number' &&
        Number.isFinite(issue.latitude) &&
        Number.isFinite(issue.longitude)
      ) {
        coordinates = { latitude: issue.latitude, longitude: issue.longitude };
      }
    }

    clusters.push({
      buildingKey,
      buildingName: group.buildingName,
      stops: sortedStops,
      floors,
      totalCount: sortedStops.length,
      openCount,
      overdueCount,
      dueSoonCount,
      criticalCount,
      assignedCount,
      inProgressCount,
      worstSlaState,
      earliestDueAt: earliestDue?.date ?? null,
      earliestDueLabel: earliestDue?.label ?? null,
      categories: Array.from(categorySet),
      coordinates,
    });
  }

  // Sort building clusters: worst SLA state -> more overdue -> highest priority -> earliest due -> more stops -> alphabetical
  return clusters.sort((a, b) => {
    const slaDiff = SLA_URGENCY_RANK[a.worstSlaState] - SLA_URGENCY_RANK[b.worstSlaState];
    if (slaDiff !== 0) return slaDiff;

    if (b.overdueCount !== a.overdueCount) return b.overdueCount - a.overdueCount;
    if (b.criticalCount !== a.criticalCount) return b.criticalCount - a.criticalCount;

    if (a.earliestDueAt && b.earliestDueAt) {
      const dueDiff = a.earliestDueAt.getTime() - b.earliestDueAt.getTime();
      if (dueDiff !== 0) return dueDiff;
    } else if (a.earliestDueAt) {
      return -1;
    } else if (b.earliestDueAt) {
      return 1;
    }

    if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
    return a.buildingName.localeCompare(b.buildingName);
  });
}

/**
 * Selects active jobs assigned to a technician (as lead or assisting crew) for their shift run sheet.
 */
export function selectRunSheetIssues<T extends RouteIssueInput>(
  issues: T[],
  options?: {
    currentUserId?: string;
    scope?: 'mine' | 'all';
  }
): T[] {
  const active = issues.filter((i) => isIssueActiveStatus(i.status));
  const scope = options?.scope ?? 'mine';
  const userId = options?.currentUserId;

  if (scope === 'all' || !userId) {
    return active;
  }

  return active.filter((issue) => {
    const leadId = issue.assignedStaffId || issue.assignedStaff?.id;
    const isLead = leadId === userId;
    const isHelper = Boolean(issue.helpers?.some((h) => h.userId === userId));
    return isLead || isHelper;
  });
}
