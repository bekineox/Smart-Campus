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

export function useNotificationStream(onNewNotification?: (notification: RealtimeNotification) => void) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    // Sync token from localStorage
    const updateToken = () => {
      const stored = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      setToken(stored);
    };

    updateToken();

    // Listen for storage events (e.g. login/logout in other tabs)
    window.addEventListener('storage', updateToken);
    return () => window.removeEventListener('storage', updateToken);
  }, []);

  useEffect(() => {
    if (!token) return;

    let eventSource: EventSource | null = null;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;
    let isCancelled = false;

    const connect = () => {
      if (isCancelled) return;

      const streamUrl = `/api/notifications/stream?token=${encodeURIComponent(token)}`;
      eventSource = new EventSource(streamUrl);

      eventSource.addEventListener('notification', (event: MessageEvent) => {
        try {
          const notification: RealtimeNotification = JSON.parse(event.data);

          // Update React Query cache immediately
          queryClient.setQueryData<RealtimeNotification[]>(['notifications'], (oldData?: RealtimeNotification[]) => {
            if (!oldData) return [notification];
            // Avoid duplicate additions
            if (oldData.some((n: RealtimeNotification) => n.id === notification.id)) return oldData;
            return [notification, ...oldData];
          });

          // Invalidate to ensure consistency
          queryClient.invalidateQueries({ queryKey: ['notifications'] });

          // Fire toast callback if provided
          if (onNewNotification) {
            onNewNotification(notification);
          }
        } catch (err) {
          console.error('Failed to parse SSE notification payload', err);
        }
      });

      eventSource.onerror = () => {
        // EventSource will automatically attempt reconnection, but if closed, retry manually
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
  }, [token, queryClient, onNewNotification]);
}
