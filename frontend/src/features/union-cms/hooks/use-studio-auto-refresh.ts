'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export const STUDIO_REFRESH_INTERVALS = [
  { value: 15_000, label: '15s' },
  { value: 30_000, label: '30s' },
  { value: 60_000, label: '1m' },
] as const;

export type StudioRefreshIntervalMs = (typeof STUDIO_REFRESH_INTERVALS)[number]['value'];
export type StudioRefreshSource = 'auto' | 'manual';

const STORAGE_KEY = 'smart-campus:union-studio:auto-refresh';
const ALLOWED_INTERVALS = new Set<number>(STUDIO_REFRESH_INTERVALS.map((i) => i.value));

function readStoredPreference(
  fallbackEnabled: boolean,
  fallbackIntervalMs: StudioRefreshIntervalMs,
): { enabled: boolean; intervalMs: StudioRefreshIntervalMs } {
  if (typeof window === 'undefined') {
    return { enabled: fallbackEnabled, intervalMs: fallbackIntervalMs };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { enabled: fallbackEnabled, intervalMs: fallbackIntervalMs };
    const parsed = JSON.parse(raw) as { enabled?: unknown; intervalMs?: unknown };
    const enabled = typeof parsed.enabled === 'boolean' ? parsed.enabled : fallbackEnabled;
    const intervalMs =
      typeof parsed.intervalMs === 'number' && ALLOWED_INTERVALS.has(parsed.intervalMs)
        ? (parsed.intervalMs as StudioRefreshIntervalMs)
        : fallbackIntervalMs;
    return { enabled, intervalMs };
  } catch {
    return { enabled: fallbackEnabled, intervalMs: fallbackIntervalMs };
  }
}

function writeStoredPreference(enabled: boolean, intervalMs: StudioRefreshIntervalMs) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled, intervalMs }));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export interface StudioAutoRefreshState {
  enabled: boolean;
  intervalMs: StudioRefreshIntervalMs;
  isRefreshing: boolean;
  isPaused: boolean;
  lastRefreshedAt: number | null;
  setEnabled: (next: boolean) => void;
  toggleEnabled: () => void;
  setIntervalMs: (next: StudioRefreshIntervalMs) => void;
  refreshNow: () => Promise<void>;
  markSynced: () => void;
}

export function useStudioAutoRefresh({
  onRefresh,
  defaultEnabled = true,
  defaultIntervalMs = 30_000,
  pauseWhen = false,
  initialSynced = false,
}: {
  onRefresh: (source: StudioRefreshSource) => Promise<void> | void;
  defaultEnabled?: boolean;
  defaultIntervalMs?: StudioRefreshIntervalMs;
  pauseWhen?: boolean;
  initialSynced?: boolean;
}): StudioAutoRefreshState {
  const [enabled, setEnabledState] = useState<boolean>(defaultEnabled);
  const [intervalMs, setIntervalMsState] = useState<StudioRefreshIntervalMs>(defaultIntervalMs);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<number | null>(null);

  const onRefreshRef = useRef(onRefresh);
  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const inFlightRef = useRef(false);
  const lastAttemptAtRef = useRef<number>(0);

  // Hydrate stored user preference once on client mount to keep SSR hydration deterministic
  useEffect(() => {
    const stored = readStoredPreference(defaultEnabled, defaultIntervalMs);
    setEnabledState(stored.enabled);
    setIntervalMsState(stored.intervalMs);
  }, [defaultEnabled, defaultIntervalMs]);

  // Record initial load completion timestamp once data is hydrated
  useEffect(() => {
    if (initialSynced && lastRefreshedAt === null) {
      const now = Date.now();
      lastAttemptAtRef.current = now;
      setLastRefreshedAt(now);
    }
  }, [initialSynced, lastRefreshedAt]);

  const setEnabled = useCallback(
    (next: boolean) => {
      setEnabledState(next);
      writeStoredPreference(next, intervalMs);
    },
    [intervalMs],
  );

  const toggleEnabled = useCallback(() => {
    setEnabledState((prev) => {
      const next = !prev;
      writeStoredPreference(next, intervalMs);
      return next;
    });
  }, [intervalMs]);

  const setIntervalMs = useCallback(
    (next: StudioRefreshIntervalMs) => {
      setIntervalMsState(next);
      writeStoredPreference(enabled, next);
    },
    [enabled],
  );

  const markSynced = useCallback(() => {
    const now = Date.now();
    lastAttemptAtRef.current = now;
    setLastRefreshedAt(now);
  }, []);

  const runRefresh = useCallback(async (source: StudioRefreshSource) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    lastAttemptAtRef.current = Date.now();
    setIsRefreshing(true);
    try {
      await onRefreshRef.current(source);
      setLastRefreshedAt(Date.now());
    } catch {
      // Preserve prior sync timestamp; callers handle user-facing error states.
    } finally {
      inFlightRef.current = false;
      setIsRefreshing(false);
    }
  }, []);

  const refreshNow = useCallback(async () => {
    await runRefresh('manual');
  }, [runRefresh]);

  useEffect(() => {
    if (!enabled || pauseWhen) return;

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      void runRefresh('auto');
    }, intervalMs);

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastAttemptAtRef.current >= intervalMs) {
        void runRefresh('auto');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, intervalMs, pauseWhen, runRefresh]);

  return {
    enabled,
    intervalMs,
    isRefreshing,
    isPaused: pauseWhen,
    lastRefreshedAt,
    setEnabled,
    toggleEnabled,
    setIntervalMs,
    refreshNow,
    markSynced,
  };
}
