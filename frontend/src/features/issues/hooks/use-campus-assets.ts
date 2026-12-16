'use client';

import { useCallback, useEffect, useMemo, useState, type SetStateAction } from 'react';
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
const ASSETS_CACHE_TTL_MS = 60_000;

let cachedAssetsPayload: { payload: Partial<CampusAssetsPayload>; expiresAt: number } | null = null;
let inFlightAssetsRequest: Promise<Partial<CampusAssetsPayload> | null> | null = null;

function isTestEnvironment(): boolean {
  return typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
}

async function loadCampusAssets(forceRefresh: boolean): Promise<Partial<CampusAssetsPayload> | null> {
  const useCache = !isTestEnvironment() && !forceRefresh;
  if (useCache && cachedAssetsPayload && Date.now() < cachedAssetsPayload.expiresAt) {
    return cachedAssetsPayload.payload;
  }

  if (forceRefresh) {
    cachedAssetsPayload = null;
  }

  if (!inFlightAssetsRequest || forceRefresh) {
    inFlightAssetsRequest = fetch('/api/assets', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as Partial<CampusAssetsPayload>;
      })
      .then((payload) => {
        if (payload && !isTestEnvironment()) {
          cachedAssetsPayload = {
            payload,
            expiresAt: Date.now() + ASSETS_CACHE_TTL_MS,
          };
        }
        return payload;
      })
      .finally(() => {
        inFlightAssetsRequest = null;
      });
  }

  return inFlightAssetsRequest;
}

/**
 * Fetches persisted QR room stickers and campus building zones from `/api/assets`
 * without requiring a React Query context, starting immediately from default presets.
 */
export function useCampusAssets() {
  const [assets, setAssets] = useState<CampusAssetPreset[]>(() => {
    const payload = !isTestEnvironment() ? cachedAssetsPayload?.payload : null;
    return Array.isArray(payload?.assets) && payload.assets.length > 0
      ? payload.assets
      : CAMPUS_ASSET_PRESETS;
  });
  const [buildings, setBuildings] = useState<string[]>(() => {
    const payload = !isTestEnvironment() ? cachedAssetsPayload?.payload : null;
    return Array.isArray(payload?.buildings) && payload.buildings.length > 0
      ? dedupeSavedZones(payload.buildings, 60)
      : DEFAULT_BUILDINGS;
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;

    const forceRefresh = reloadNonce > 0;
    const hasFreshCache =
      !isTestEnvironment() &&
      !forceRefresh &&
      cachedAssetsPayload !== null &&
      Date.now() < cachedAssetsPayload.expiresAt;

    let cancelled = false;
    if (!hasFreshCache) {
      setIsLoading(true);
    }

    loadCampusAssets(forceRefresh)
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

  const updateAssets = useCallback((updater: SetStateAction<CampusAssetPreset[]>) => {
    setAssets((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (cachedAssetsPayload) {
        cachedAssetsPayload = {
          payload: {
            ...cachedAssetsPayload.payload,
            assets: next,
          },
          expiresAt: Date.now() + ASSETS_CACHE_TTL_MS,
        };
      }
      return next;
    });
  }, []);

  const refetch = () => setReloadNonce((n) => n + 1);

  return {
    assets,
    setAssets: updateAssets,
    buildings: mergedBuildings,
    isLoading,
    refetch,
  };
}
