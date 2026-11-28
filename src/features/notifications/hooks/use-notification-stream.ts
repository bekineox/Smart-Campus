'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';

export interface RealtimeNotification {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  issueId?: string | null;
  createdAt: string;
}

const POLL_INTERVAL_MS = 10_000;

function hasAuthCookieMarker(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((cookie) => cookie.trim().startsWith('sc_auth_present='));
}

/**
 * Polls `/api/notifications?since=...` cleanly when authenticated and visible.
 * Replaces stateful long-lived SSE lambdas so multi-instance serverless
 * deployments (e.g. Vercel) never miss notifications or hit function timeouts.
 */
export function useNotificationStream(
  onNewNotification?: (notification: RealtimeNotification) => void
) {
  const queryClient = useQueryClient();
  const [hasSession, setHasSession] = useState(false);
  const callbackRef = useRef(onNewNotification);

  useEffect(() => {
    callbackRef.current = onNewNotification;
  }, [onNewNotification]);

  useEffect(() => {
    const updateSessionState = () => {
      const marker = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      setHasSession(Boolean(marker || hasAuthCookieMarker()));
    };

    updateSessionState();

    window.addEventListener('storage', updateSessionState);
    return () => window.removeEventListener('storage', updateSessionState);
  }, []);

  useEffect(() => {
    if (!hasSession) return;

    let isCancelled = false;
    let isFetching = false;
    let cursorIso = new Date().toISOString();
    const seenIds = new Set<string>();

    const pollUpdates = async () => {
      if (isCancelled || isFetching) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }

      isFetching = true;
      try {
        const res = await fetchWithAuth(
          `/api/notifications?since=${encodeURIComponent(cursorIso)}`,
          { credentials: 'include' }
        );
        if (!res.ok || isCancelled) return;

        const payload = await res.json();
        const incoming: RealtimeNotification[] = Array.isArray(payload) ? payload : [];
        if (incoming.length === 0) return;

        const fresh: RealtimeNotification[] = [];
        for (const item of incoming) {
          if (item.createdAt && item.createdAt > cursorIso) {
            cursorIso = item.createdAt;
          }
          if (!seenIds.has(item.id)) {
            seenIds.add(item.id);
            fresh.push(item);
          }
        }

        if (seenIds.size > 500) {
          seenIds.clear();
          for (const item of incoming) seenIds.add(item.id);
        }

        if (fresh.length === 0) return;

        queryClient.setQueryData<RealtimeNotification[]>(['notifications'], (oldData) => {
          const existing = oldData ?? [];
          const existingIds = new Set(existing.map((n) => n.id));
          const uniqueNew = fresh.filter((n) => !existingIds.has(n.id));
          if (uniqueNew.length === 0) return oldData;
          return [...uniqueNew.reverse(), ...existing];
        });

        queryClient.invalidateQueries({ queryKey: ['notifications'] });

        for (const notification of fresh) {
          callbackRef.current?.(notification);
        }
      } catch {
        // Silent retry on next interval / visibility regain
      } finally {
        isFetching = false;
      }
    };

    const intervalId = window.setInterval(pollUpdates, POLL_INTERVAL_MS);

    const handleWakeup = () => {
      if (document.visibilityState === 'visible') {
        void pollUpdates();
      }
    };

    document.addEventListener('visibilitychange', handleWakeup);
    window.addEventListener('focus', handleWakeup);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleWakeup);
      window.removeEventListener('focus', handleWakeup);
    };
  }, [hasSession, queryClient]);
}
