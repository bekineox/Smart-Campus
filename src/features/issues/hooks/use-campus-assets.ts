'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CAMPUS_ASSET_PRESETS,
  type CampusAssetPreset,
} from '@/features/issues/utils/qr-location';
import { CAMPUS_ZONE_PRESETS, dedupeSavedZones } from '@/features/issues/utils/building-watch';

export interface CampusAssetsPayload {
  assets: CampusAssetPreset[];
  buildings: string[];
}

const DEFAULT_BUILDINGS = [...CAMPUS_ZONE_PRESETS].sort((a, b) => a.localeCompare(b));

/**
 * Fetches persisted QR room stickers and campus building zones from `/api/assets`
 * without requiring a React Query context, starting immediately from default presets.
 */
export function useCampusAssets() {
  const [assets, setAssets] = useState<CampusAssetPreset[]>(CAMPUS_ASSET_PRESETS);
  const [buildings, setBuildings] = useState<string[]>(DEFAULT_BUILDINGS);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;

    let cancelled = false;
    setIsLoading(true);

    fetch('/api/assets', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as Partial<CampusAssetsPayload>;
      })
      .then((payload) => {
        if (cancelled || !payload) return;
        if (Array.isArray(payload.assets) && payload.assets.length > 0) {
          setAssets(payload.assets);
        }
        if (Array.isArray(payload.buildings) && payload.buildings.length > 0) {
          setBuildings(dedupeSavedZones(payload.buildings, 60));
        }
      })
      .catch(() => {
        // Retain preset fallback cleanly
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  const mergedBuildings = useMemo(
    () =>
      dedupeSavedZones(
        [...buildings, ...assets.map((a) => a.building), ...DEFAULT_BUILDINGS],
        60
      ).sort((a, b) => a.localeCompare(b)),
    [buildings, assets]
  );

  const refetch = () => setReloadNonce((n) => n + 1);

  return {
    assets,
    setAssets,
    buildings: mergedBuildings,
    isLoading,
    refetch,
  };
}
