'use client';

import React, { createContext, useState, useCallback, useEffect, useRef, useContext } from 'react';
import { QueryClientContext } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import {
  useNotificationStream,
  type RealtimeNotification,
  type StreamConnectionState,
} from '@/features/notifications/hooks/use-notification-stream';
import { useSession } from '@/components/providers/session-provider';
import { Bell, X, ExternalLink } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { fluentTransition } from '@/lib/motion';

const StreamStatusContext = createContext<StreamConnectionState>('idle');

export function useNotificationStreamStatus(): StreamConnectionState {
  return useContext(StreamStatusContext);
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<RealtimeNotification[]>([]);
  const router = useRouter();
  const queryClient = useContext(QueryClientContext);
  const { roleBasePath } = useSession();
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const handleNewNotification = useCallback((notification: RealtimeNotification) => {
    setToasts((prev) => [notification, ...prev.filter((t) => t.id !== notification.id)].slice(0, 5));

    const existing = timersRef.current.get(notification.id);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      timersRef.current.delete(notification.id);
      setToasts((prev) => prev.filter((t) => t.id !== notification.id));
    }, 7000);
    timersRef.current.set(notification.id, timer);
  }, []);

  const streamStatus = useNotificationStream(handleNewNotification);

  const removeToast = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleToastClick = (toast: RealtimeNotification) => {
    removeToast(toast.id);
    if (!toast.read) {
      queryClient?.setQueryData<RealtimeNotification[]>(['notifications'], (old) =>
        old ? old.map((n) => (n.id === toast.id ? { ...n, read: true } : n)) : old
      );
      void fetchWithAuth(`/api/notifications/${toast.id}/read`, {
        method: 'POST',
        credentials: 'include',
      })
        .then(() => {
          queryClient?.invalidateQueries({ queryKey: ['notifications'] });
        })
        .catch(() => {});
    }
    if (toast.issueId) {
      router.push(`${roleBasePath}/issues/${toast.issueId}`);
    }
  };

  return (
    <StreamStatusContext.Provider value={streamStatus}>
      {children}

      {/* Floating Acrylic Real-Time Notification Toasts */}
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 md:px-0">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.97 }}
              transition={fluentTransition}
              onClick={() => handleToastClick(toast)}
              className="acrylic-surface group pointer-events-auto relative flex cursor-pointer items-start gap-3 overflow-hidden rounded-lg p-3.5 text-foreground transition-colors hover:border-[var(--border-hover)]"
            >
              {/* Top Fluent Azure telemetry hairline */}
              <div className="absolute top-0 right-0 left-0 h-[2px] bg-[var(--accent-signal)]" />

              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] text-[var(--accent-signal)]">
                <Bell className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1 pr-3">
                <div className="mb-0.5 flex items-center gap-1.5">
                  <span className="font-mono text-[12px] font-semibold uppercase tracking-wider text-[var(--accent-signal-foreground)]">
                    Live Update
                  </span>
                </div>
                <p className="text-[13px] leading-snug font-medium text-foreground">
                  {toast.message}
                </p>
                {toast.issueId && (
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-muted-foreground group-hover:text-foreground">
                    View details <ExternalLink className="h-3 w-3" />
                  </span>
                )}
              </div>

              <button
                onClick={(e) => removeToast(toast.id, e)}
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title="Dismiss"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </StreamStatusContext.Provider>
  );
}
