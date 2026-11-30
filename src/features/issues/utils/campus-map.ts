import { CAMPUS_ASSET_PRESETS, type CampusAssetPreset } from '@/features/issues/utils/qr-location';

export interface CampusMapBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export interface CampusMapLandmark {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
}

export function parseCoordinateNumber(value?: number | string | null): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isValidCoordinatePair(
  latitude?: number | string | null,
  longitude?: number | string | null
): boolean {
  const lat = parseCoordinateNumber(latitude);
  const lng = parseCoordinateNumber(longitude);
  if (lat === null || lng === null) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function buildGoogleMapsUrl(latitude: number | string, longitude: number | string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`;
}

/**
 * Deduplicates campus asset presets into building-level map landmarks with valid coordinates.
 */
export function buildCampusLandmarks(
  assets: CampusAssetPreset[] = CAMPUS_ASSET_PRESETS
): CampusMapLandmark[] {
  const source = assets.length > 0 ? assets : CAMPUS_ASSET_PRESETS;
  const byBuilding = new Map<string, CampusMapLandmark>();

  for (const asset of source) {
    if (
      typeof asset.latitude !== 'number' ||
      !Number.isFinite(asset.latitude) ||
      typeof asset.longitude !== 'number' ||
      !Number.isFinite(asset.longitude)
    ) {
      continue;
    }

    const buildingName = asset.building.trim();
    if (!buildingName) continue;
    const key = buildingName.toLowerCase();
    if (byBuilding.has(key)) continue;

    byBuilding.set(key, {
      id: asset.assetId || key,
      label: buildingName,
      latitude: asset.latitude,
      longitude: asset.longitude,
    });
  }

  return Array.from(byBuilding.values());
}

/**
 * Computes padded bounding box covering campus landmarks and an optional selected GPS pin.
 */
export function computeCampusMapBounds(
  landmarks: CampusMapLandmark[],
  pin?: { latitude: number; longitude: number } | null
): CampusMapBounds {
  const points = [
    ...landmarks.map((l) => ({ lat: l.latitude, lng: l.longitude })),
    ...(pin ? [{ lat: pin.latitude, lng: pin.longitude }] : []),
  ];

  if (points.length === 0) {
    return {
      minLat: 9.0325,
      maxLat: 9.0375,
      minLng: 38.758,
      maxLng: 38.764,
    };
  }

  let minLat = points[0].lat;
  let maxLat = points[0].lat;
  let minLng = points[0].lng;
  let maxLng = points[0].lng;

  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
  }

  const latSpan = Math.max(maxLat - minLat, 0.0025);
  const lngSpan = Math.max(maxLng - minLng, 0.003);
  const latPad = latSpan * 0.22;
  const lngPad = lngSpan * 0.18;

  return {
    minLat: minLat - latPad,
    maxLat: maxLat + latPad,
    minLng: minLng - lngPad,
    maxLng: maxLng + lngPad,
  };
}

export function projectCoordsToPercent(
  latitude: number,
  longitude: number,
  bounds: CampusMapBounds
): { xPct: number; yPct: number } {
  const lngSpan = Math.max(bounds.maxLng - bounds.minLng, 1e-6);
  const latSpan = Math.max(bounds.maxLat - bounds.minLat, 1e-6);

  const rawX = ((longitude - bounds.minLng) / lngSpan) * 100;
  const rawY = ((bounds.maxLat - latitude) / latSpan) * 100;

  return {
    xPct: Math.min(Math.max(rawX, 2), 98),
    yPct: Math.min(Math.max(rawY, 4), 96),
  };
}

export function unprojectPercentToCoords(
  xPct: number,
  yPct: number,
  bounds: CampusMapBounds
): { latitude: number; longitude: number } {
  const clampedX = Math.min(Math.max(xPct, 0), 100);
  const clampedY = Math.min(Math.max(yPct, 0), 100);

  const longitude = bounds.minLng + (clampedX / 100) * (bounds.maxLng - bounds.minLng);
  const latitude = bounds.maxLat - (clampedY / 100) * (bounds.maxLat - bounds.minLat);

  return {
    latitude: Number(latitude.toFixed(6)),
    longitude: Number(longitude.toFixed(6)),
  };
}
