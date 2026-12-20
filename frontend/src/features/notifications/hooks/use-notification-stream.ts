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

export type StreamConnectionState = 'idle' | 'connecting' | 'live' | 'polling';

const POLL_INTERVAL_MS = 10_000;
const SSE_RETRY_DELAY_MS = 3_000;
const MAX_SEEN_IDS = 500;
const EVENT_SOURCE_CLOSED = 2;

function rememberBoundedId(seenIds: Set<string>, id: string, maxSize = MAX_SEEN_IDS): void {
  if (seenIds.has(id)) {
    seenIds.delete(id);
  }
  seenIds.add(id);
  while (seenIds.size > maxSize) {
    const oldest = seenIds.values().next().value;
    if (oldest === undefined) break;
    seenIds.delete(oldest);
  }
}

function hasAuthCookieMarker(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((cookie) => cookie.trim().startsWith('sc_auth_present='));
}

/**
 * Subscribes to `/api/notifications/stream` (SSE with DB cursor sync for cross-instance
 * serverless delivery) when visible & authenticated, and seamlessly falls back to
 * cursor-based polling (`/api/notifications?since=...`) if SSE is unavailable or interrupted.
 */
export function useNotificationStream(
  onNewNotification?: (notification: RealtimeNotification) => void
): StreamConnectionState {
  const queryClient = useQueryClient();
  const [hasSession, setHasSession] = useState(false);
  const [streamState, setStreamState] = useState<StreamConnectionState>('idle');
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
    if (!hasSession) {
      setStreamState('idle');
      return;
    }

    let isCancelled = false;
    let isFetching = false;
    let cursorIso = new Date().toISOString();
    const seenIds = new Set<string>();
    let eventSource: EventSource | null = null;
    let pollIntervalId: number | null = null;
    let reconnectTimerId: number | null = null;

    const handleIncoming = (incoming: RealtimeNotification[]) => {
      if (isCancelled || incoming.length === 0) return;

      const fresh: RealtimeNotification[] = [];
      for (const item of incoming) {
        if (item.createdAt && item.createdAt > cursorIso) {
          cursorIso = item.createdAt;
        }
        if (!seenIds.has(item.id)) {
          rememberBoundedId(seenIds, item.id);
          fresh.push(item);
        }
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
    };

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
        handleIncoming(incoming);
      } catch {
        // Silent retry on next interval / visibility regain
      } finally {
        isFetching = false;
      }
    };

    const closeEventSource = () => {
      if (reconnectTimerId !== null) {
        window.clearTimeout(reconnectTimerId);
        reconnectTimerId = null;
      }
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
    };

    const stopPolling = () => {
      if (pollIntervalId !== null) {
        window.clearInterval(pollIntervalId);
        pollIntervalId = null;
      }
    };

    const startPolling = () => {
      if (pollIntervalId !== null) return;
      setStreamState('polling');
      pollIntervalId = window.setInterval(() => {
        void pollUpdates();
      }, POLL_INTERVAL_MS);
    };

    const connectSse = () => {
      if (isCancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      if (typeof EventSource === 'undefined') {
        startPolling();
        return;
      }

      closeEventSource();
      setStreamState('connecting');
      const source = new EventSource(
        `/api/notifications/stream?since=${encodeURIComponent(cursorIso)}`,
        { withCredentials: true }
      );
      eventSource = source;

      source.addEventListener('connected', () => {
        stopPolling();
        if (!isCancelled) {
          setStreamState('live');
        }
      });

      source.addEventListener('notification', (event) => {
        try {
          const parsed = JSON.parse((event as MessageEvent<string>).data) as RealtimeNotification;
          if (parsed && parsed.id) {
            handleIncoming([parsed]);
          }
        } catch {
          // Ignore malformed frame
        }
      });

      source.onerror = () => {
        closeEventSource();
        if (isCancelled) return;
        startPolling();
        reconnectTimerId = window.setTimeout(connectSse, SSE_RETRY_DELAY_MS);
      };
    };

    connectSse();

    const handleWakeup = () => {
      if (document.visibilityState === 'hidden') {
        closeEventSource();
        stopPolling();
        return;
      }

      const isStreamHealthy =
        eventSource !== null && eventSource.readyState !== EVENT_SOURCE_CLOSED;
      if (isStreamHealthy) {
        return;
      }

      void pollUpdates();
      connectSse();
    };

    document.addEventListener('visibilitychange', handleWakeup);
    window.addEventListener('focus', handleWakeup);

    return () => {
      isCancelled = true;
      closeEventSource();
      stopPolling();
      document.removeEventListener('visibilitychange', handleWakeup);
      window.removeEventListener('focus', handleWakeup);
    };
  }, [hasSession, queryClient]);

  return streamState;
}
