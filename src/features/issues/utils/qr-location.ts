export type IssueCategoryValue =
  | 'DORMITORY'
  | 'WATER'
  | 'ELECTRICITY'
  | 'CLASSROOM'
  | 'CAFETERIA'
  | 'ENVIRONMENT'
  | 'SECURITY';

export interface CampusAssetPreset {
  assetId: string;
  building: string;
  room: string;
  assetLabel: string;
  category: IssueCategoryValue;
  latitude?: number;
  longitude?: number;
}

export interface QrScanContext {
  building: string;
  room: string;
  assetId: string;
  assetLabel: string;
  location: string;
  category: IssueCategoryValue;
  latitude: string;
  longitude: string;
  suggestedTitle: string;
  isPreFilled: boolean;
}

const VALID_CATEGORIES = new Set<string>([
  'DORMITORY',
  'WATER',
  'ELECTRICITY',
  'CLASSROOM',
  'CAFETERIA',
  'ENVIRONMENT',
  'SECURITY',
]);

export const CAMPUS_ASSET_PRESETS: CampusAssetPreset[] = [
  {
    assetId: 'ASSET-LIB-3F-AC',
    building: 'Main Library',
    room: '3rd Floor Study Wing (AC Zone)',
    assetLabel: 'HVAC / AC Unit',
    category: 'ELECTRICITY',
    latitude: 9.0352,
    longitude: 38.7614,
  },
  {
    assetId: 'ASSET-SCI-204',
    building: 'Science Building',
    room: '2nd Floor, Lab 204',
    assetLabel: 'Lab Projector & Power Panel',
    category: 'CLASSROOM',
    latitude: 9.0348,
    longitude: 38.7621,
  },
  {
    assetId: 'ASSET-DORMA-2F',
    building: 'Dormitory Block A',
    room: '2nd Floor West Restrooms',
    assetLabel: 'Supply Line & Restroom Fixtures',
    category: 'WATER',
    latitude: 9.0361,
    longitude: 38.7602,
  },
  {
    assetId: 'ASSET-DORMB-LIGHT',
    building: 'Dormitory Block B',
    room: '1st Floor Main Corridor',
    assetLabel: 'Corridor Lighting & Outlets',
    category: 'DORMITORY',
    latitude: 9.0365,
    longitude: 38.7598,
  },
  {
    assetId: 'ASSET-CAF-HVAC',
    building: 'Central Cafeteria',
    room: 'Kitchen Hood & Serving Hall',
    assetLabel: 'Exhaust Hood & Cold Storage',
    category: 'CAFETERIA',
    latitude: 9.0342,
    longitude: 38.7609,
  },
  {
    assetId: 'ASSET-GATE3-LIGHT',
    building: 'Gate 3 Entrance',
    room: 'Main Walkway & Security Post',
    assetLabel: 'Streetlight Pole & Access Gate',
    category: 'ENVIRONMENT',
    latitude: 9.0335,
    longitude: 38.763,
  },
  {
    assetId: 'ASSET-GEN-01',
    building: 'Utility Plant',
    room: 'Main Standby Generator Bay',
    assetLabel: 'Backup Generator #1',
    category: 'ELECTRICITY',
    latitude: 9.0339,
    longitude: 38.7591,
  },
  {
    assetId: 'ASSET-SEC-MAIN',
    building: 'Administration Gate',
    room: 'Turnstile & Camera Post',
    assetLabel: 'Access Control Reader',
    category: 'SECURITY',
    latitude: 9.0346,
    longitude: 38.7626,
  },
];

export function formatStickerLocation(
  building?: string | null,
  room?: string | null,
  assetId?: string | null
): string {
  const cleanBuilding = (building ?? '').trim();
  const cleanRoom = (room ?? '').trim();
  const cleanAsset = (assetId ?? '').trim();

  const base =
    cleanBuilding && cleanRoom
      ? `${cleanBuilding}, ${cleanRoom}`
      : cleanBuilding || cleanRoom;

  if (!base) return cleanAsset;
  return cleanAsset ? `${base} [${cleanAsset}]` : base;
}

export function buildQrReportPath(asset: {
  building: string;
  room: string;
  assetId?: string;
  assetLabel?: string;
  category?: IssueCategoryValue;
  latitude?: number | string | null;
  longitude?: number | string | null;
}): string {
  const params = new URLSearchParams();
  if (asset.building.trim()) params.set('building', asset.building.trim());
  if (asset.room.trim()) params.set('room', asset.room.trim());
  if (asset.assetId?.trim()) params.set('assetId', asset.assetId.trim());
  if (asset.assetLabel?.trim()) params.set('asset', asset.assetLabel.trim());
  if (asset.category) params.set('category', asset.category);
  if (asset.latitude !== undefined && asset.latitude !== null && `${asset.latitude}`.trim() !== '') {
    params.set('lat', String(asset.latitude));
  }
  if (asset.longitude !== undefined && asset.longitude !== null && `${asset.longitude}`.trim() !== '') {
    params.set('lng', String(asset.longitude));
  }
  return `/report-issue?${params.toString()}`;
}

export function parseQrScanParams(
  params: Pick<URLSearchParams, 'get'>,
  presets: CampusAssetPreset[] = CAMPUS_ASSET_PRESETS
): QrScanContext | null {
  const rawAssetId = params.get('assetId')?.trim() ?? '';
  const preset = rawAssetId
    ? presets.find((p) => p.assetId.toLowerCase() === rawAssetId.toLowerCase())
    : undefined;

  const building = params.get('building')?.trim() || preset?.building || '';
  const room = params.get('room')?.trim() || preset?.room || '';
  const assetLabel = params.get('asset')?.trim() || preset?.assetLabel || '';
  const assetId = preset?.assetId || rawAssetId;
  const rawLocation = params.get('location')?.trim() || '';

  const location =
    rawLocation || formatStickerLocation(building, room, assetId);

  const rawCategory = (params.get('category')?.trim().toUpperCase() ||
    preset?.category ||
    '') as string;
  const category: IssueCategoryValue = VALID_CATEGORIES.has(rawCategory)
    ? (rawCategory as IssueCategoryValue)
    : 'DORMITORY';

  const rawLat = params.get('lat') ?? params.get('latitude') ?? (preset?.latitude !== undefined ? String(preset.latitude) : '');
  const rawLng = params.get('lng') ?? params.get('longitude') ?? (preset?.longitude !== undefined ? String(preset.longitude) : '');

  const parsedLat = rawLat.trim() !== '' && Number.isFinite(Number(rawLat)) ? Number(rawLat).toFixed(6) : '';
  const parsedLng = rawLng.trim() !== '' && Number.isFinite(Number(rawLng)) ? Number(rawLng).toFixed(6) : '';

  const hasAnySignal = Boolean(
    building || room || assetId || rawLocation || params.get('category')
  );
  if (!hasAnySignal) return null;

  const suggestedTitle = assetLabel
    ? `${assetLabel} issue in ${building || room || location}`.slice(0, 100)
    : '';

  return {
    building,
    room,
    assetId,
    assetLabel,
    location,
    category,
    latitude: parsedLat,
    longitude: parsedLng,
    suggestedTitle,
    isPreFilled: true,
  };
}

export interface ResolvedQrScanResult {
  ok: true;
  path: string;
  context: QrScanContext;
  matchedPreset?: CampusAssetPreset;
}

export interface ResolvedQrScanError {
  ok: false;
  error: string;
}

export function buildStudentQuickReportPath(
  context: QrScanContext,
  options?: { quick?: boolean }
): string {
  const params = new URLSearchParams();
  if (context.building) params.set('building', context.building);
  if (context.room) params.set('room', context.room);
  if (context.assetId) params.set('assetId', context.assetId);
  if (context.assetLabel) params.set('asset', context.assetLabel);
  if (context.category) params.set('category', context.category);
  if (!context.building && !context.room && context.location) {
    params.set('location', context.location);
  }
  if (context.latitude) params.set('lat', context.latitude);
  if (context.longitude) params.set('lng', context.longitude);
  if (options?.quick !== false) {
    params.set('quick', '1');
  }
  return `/student/report-issue?${params.toString()}`;
}

export function searchAssetPresets(
  query: string,
  presets: CampusAssetPreset[] = CAMPUS_ASSET_PRESETS
): CampusAssetPreset[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return presets;
  return presets.filter(
    (preset) =>
      preset.assetId.toLowerCase().includes(clean) ||
      preset.building.toLowerCase().includes(clean) ||
      preset.room.toLowerCase().includes(clean) ||
      preset.assetLabel.toLowerCase().includes(clean) ||
      preset.category.toLowerCase().includes(clean)
  );
}

/**
 * Resolves a raw QR string (full URL, relative /report-issue path, query string,
 * or asset code like "ASSET-SCI-204") into a validated QrScanContext & redirect path.
 */
export function resolveQrInputToReportParams(
  rawInput: string,
  presets: CampusAssetPreset[] = CAMPUS_ASSET_PRESETS
): ResolvedQrScanResult | ResolvedQrScanError {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Enter an asset code (e.g. ASSET-SCI-204) or scan a campus QR sticker.',
    };
  }

  // 1. Try URL / path with query parameters
  let searchParams: URLSearchParams | null = null;
  if (trimmed.includes('?')) {
    try {
      const normalized = trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? new URL(trimmed)
        : new URL(trimmed, 'https://smart-campus.local');
      searchParams = normalized.searchParams;
    } catch {
      const queryPart = trimmed.slice(trimmed.indexOf('?') + 1);
      searchParams = new URLSearchParams(queryPart);
    }
  } else if (trimmed.includes('=') && (trimmed.includes('assetId=') || trimmed.includes('building=') || trimmed.includes('location='))) {
    searchParams = new URLSearchParams(trimmed);
  }

  if (searchParams) {
    const context = parseQrScanParams(searchParams, presets);
    if (context) {
      const matchedPreset = context.assetId
        ? presets.find((p) => p.assetId.toLowerCase() === context.assetId.toLowerCase())
        : undefined;
      return {
        ok: true,
        context,
        matchedPreset,
        path: buildStudentQuickReportPath(context, { quick: true }),
      };
    }
    return {
      ok: false,
      error: 'The scanned QR link did not contain recognized room or asset details.',
    };
  }

  // 2. Direct asset code lookup (e.g. ASSET-SCI-204)
  const preset = presets.find(
    (p) => p.assetId.toLowerCase() === trimmed.toLowerCase()
  );
  if (preset) {
    const context = parseQrScanParams(
      new URLSearchParams({ assetId: preset.assetId }),
      presets
    )!;
    return {
      ok: true,
      context,
      matchedPreset: preset,
      path: buildStudentQuickReportPath(context, { quick: true }),
    };
  }

  return {
    ok: false,
    error: `No campus asset matched "${trimmed}". Try a sticker code like ASSET-SCI-204 or pick one below.`,
  };
}
