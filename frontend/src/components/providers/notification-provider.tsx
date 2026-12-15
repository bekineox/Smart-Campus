'use client';

import React, { useState, useCallback, useEffect, useRef, useContext } from 'react';
import { QueryClientContext } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { useNotificationStream, RealtimeNotification } from '@/features/notifications/hooks/use-notification-stream';
import { useSession } from '@/components/providers/session-provider';
import { Bell, X, ExternalLink } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<RealtimeNotification[]>([]);
  const router = useRouter();
  const queryClient = useContext(QueryClientContext);
  const { roleBasePath } = useSession();
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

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

  useNotificationStream(handleNewNotification);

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
    <>
      {children}

      {/* Floating Real-Time Notification Toasts Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 md:px-0">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 50, scale: 0.9 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              onClick={() => handleToastClick(toast)}
              className="pointer-events-auto cursor-pointer flex items-start gap-3 p-4 bg-card border border-primary/30 text-foreground rounded-xl shadow-2xl backdrop-blur-md hover:border-primary transition-all group relative overflow-hidden"
            >
              {/* Subtle top indicator bar */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-[var(--teal)] to-[#7FE0C7]" />

              {/* Icon Container */}
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary flex-shrink-0 mt-0.5">
                <Bell className="w-5 h-5 animate-bounce" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pr-4">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[12px] font-bold text-primary tracking-wide uppercase">New Notification</span>
                </div>
                <p className="text-[13px] font-medium leading-snug text-foreground group-hover:text-primary transition-colors">
                  {toast.message}
                </p>
                {toast.issueId && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground mt-2 group-hover:underline">
                    View details <ExternalLink className="w-3 h-3" />
                  </span>
                )}
              </div>

              {/* Close button */}
              <button
                onClick={(e) => removeToast(toast.id, e)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                title="Dismiss"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
