'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export interface RealtimeNotification {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  issueId?: string | null;
  createdAt: string;
}

function hasAuthCookieMarker(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((cookie) => cookie.trim().startsWith('sc_auth_present='));
}

export function useNotificationStream(onNewNotification?: (notification: RealtimeNotification) => void) {
  const queryClient = useQueryClient();
  const [hasSession, setHasSession] = useState(false);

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

    let eventSource: EventSource | null = null;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;
    let isCancelled = false;

    const connect = () => {
      if (isCancelled) return;

      eventSource = new EventSource('/api/notifications/stream', { withCredentials: true });

      eventSource.addEventListener('notification', (event: MessageEvent) => {
        try {
          const notification: RealtimeNotification = JSON.parse(event.data);

          queryClient.setQueryData<RealtimeNotification[]>(['notifications'], (oldData?: RealtimeNotification[]) => {
            if (!oldData) return [notification];
            if (oldData.some((n: RealtimeNotification) => n.id === notification.id)) return oldData;
            return [notification, ...oldData];
          });

          queryClient.invalidateQueries({ queryKey: ['notifications'] });

          if (onNewNotification) {
            onNewNotification(notification);
          }
        } catch (err) {
          console.error('Failed to parse SSE notification payload', err);
        }
      });

      eventSource.onerror = () => {
        if (eventSource?.readyState === EventSource.CLOSED && !isCancelled) {
          eventSource.close();
          retryTimeout = setTimeout(connect, 5000);
        }
      };
    };

    connect();

    return () => {
      isCancelled = true;
      if (retryTimeout) clearTimeout(retryTimeout);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [hasSession, queryClient, onNewNotification]);
}
