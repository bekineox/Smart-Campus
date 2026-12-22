'use client';

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  PublicAdvisoryItem,
  PublicConcernSummary,
  PublicOverviewResponse,
} from './services-data';

export interface PublicOverviewState {
  hasLiveData: boolean;
  isLoading: boolean;
  stats: PublicOverviewResponse['stats'] | null;
  issues: readonly PublicConcernSummary[];
  advisories: readonly PublicAdvisoryItem[];
  lastUpdatedAt: string | null;
}

const INITIAL_LOADING_STATE: PublicOverviewState = {
  hasLiveData: false,
  isLoading: true,
  stats: null,
  issues: [],
  advisories: [],
  lastUpdatedAt: null,
};

const PublicOverviewContext = createContext<{
  provided: boolean;
  state: PublicOverviewState;
}>({
  provided: false,
  state: INITIAL_LOADING_STATE,
});

export function normalizePublicOverview(
  payload: Partial<PublicOverviewResponse> | null | undefined,
  fetchedAt?: string
): PublicOverviewState {
  if (!payload || !payload.hasLiveData) {
    return {
      hasLiveData: false,
      isLoading: false,
      stats: null,
      issues: Array.isArray(payload?.issues) ? payload.issues : [],
      advisories: Array.isArray(payload?.advisories) ? payload.advisories : [],
      lastUpdatedAt: null,
    };
  }

  return {
    hasLiveData: true,
    isLoading: false,
    stats: payload.stats ?? null,
    issues: Array.isArray(payload.issues) ? payload.issues : [],
    advisories: Array.isArray(payload.advisories) ? payload.advisories : [],
    lastUpdatedAt: fetchedAt ?? new Date().toISOString(),
  };
}

export function PublicOverviewProvider({
  children,
  initialData,
}: {
  children: React.ReactNode;
  initialData?: PublicOverviewState;
}) {
  const parent = useContext(PublicOverviewContext);
  const skipBecauseParentProvided = parent.provided && !initialData?.hasLiveData;

  const normalizedInitial = useMemo<PublicOverviewState>(
    () => (initialData ? { ...initialData, isLoading: false } : INITIAL_LOADING_STATE),
    [initialData]
  );

  const [state, setState] = useState<PublicOverviewState>(normalizedInitial);
  const hasSsrDataRef = useRef(Boolean(initialData?.hasLiveData));

  useEffect(() => {
    if (initialData?.hasLiveData) {
      hasSsrDataRef.current = true;
      setState({ ...initialData, isLoading: false });
    }
  }, [initialData]);

  useEffect(() => {
    if (skipBecauseParentProvided || hasSsrDataRef.current) return;
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;

    const controller = new AbortController();

    fetch('/api/public/overview', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: Partial<PublicOverviewResponse> | null) => {
        if (controller.signal.aborted) return;
        setState(normalizePublicOverview(payload));
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setState((prev) => ({ ...prev, isLoading: false }));
      });

    return () => controller.abort();
  }, [skipBecauseParentProvided]);

  const contextValue = useMemo(
    () => ({ provided: true, state }),
    [state]
  );

  if (skipBecauseParentProvided) {
    return <>{children}</>;
  }

  return (
    <PublicOverviewContext.Provider value={contextValue}>
      {children}
    </PublicOverviewContext.Provider>
  );
}

/**
 * Reads shared public overview metrics, concerns, and advisories from
 * `PublicOverviewProvider`. Falls back to a standalone fetch only if a
 * component is rendered outside the marketing layout (e.g. isolated tests).
 */
export function usePublicOverview(): PublicOverviewState {
  const ctx = useContext(PublicOverviewContext);
  const [localState, setLocalState] = useState<PublicOverviewState>(INITIAL_LOADING_STATE);

  useEffect(() => {
    if (ctx.provided) return;
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;

    const controller = new AbortController();
    fetch('/api/public/overview', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: Partial<PublicOverviewResponse> | null) => {
        if (controller.signal.aborted) return;
        setLocalState(normalizePublicOverview(payload));
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setLocalState((prev) => ({ ...prev, isLoading: false }));
      });

    return () => controller.abort();
  }, [ctx.provided]);

  return ctx.provided ? ctx.state : localState;
}
