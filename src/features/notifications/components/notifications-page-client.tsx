'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  Calendar,
} from 'lucide-react';

export interface NotificationItem {
  id: string;
  message: string;
  read: boolean;
  issueId?: string;
  createdAt: string;
}

interface NotificationsPageClientProps {
  getIssueUrl: (issueId: string) => string;
}

export function NotificationsPageClient({ getIssueUrl }: NotificationsPageClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  // Query to fetch user notifications
  const { data: notifications, isLoading } = useQuery<NotificationItem[]>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          router.push('/login');
        }
        throw new Error('Failed to fetch notifications');
      }
      return response.json();
    },
    enabled: !!token,
  });

  // Mutation to mark notification as read
  const readMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetchWithAuth(`/api/notifications/${id}/read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to mark as read');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  // Helper to mark all notifications as read
  const markAllAsRead = async () => {
    if (!notifications) return;
    const unread = notifications.filter((n) => !n.read);

    // Fire read mutations in parallel
    await Promise.all(
      unread.map((n) =>
        fetchWithAuth(`/api/notifications/${n.id}/read`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        })
      )
    );
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    }) + ' at ' + new Date(dateString).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const hasUnread = notifications?.some((n) => !n.read) ?? false;

  if (!token) return null;

  return (
    <>
      <Topbar title="Notifications" subtitle="Stay updated with your campus activities" />

      <div className="p-6 max-w-3xl mx-auto space-y-6">

        {/* Header Action Row */}
        {notifications && notifications.length > 0 && (
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-foreground">All Notifications</h2>
            {hasUnread && (
              <Button
                variant="outline"
                size="sm"
                onClick={markAllAsRead}
                className="h-8 rounded-lg text-[12px] font-medium border-border hover:bg-secondary flex items-center gap-1.5"
              >
                <CheckCheck className="w-4 h-4" /> Mark all as read
              </Button>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading notifications...</p>
          </div>
        ) : !notifications || notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center bg-card border border-border rounded-xl shadow-sm">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <Bell className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-[18px] font-bold text-foreground mb-2">No new notifications</h3>
            <p className="text-[14px] text-muted-foreground max-w-xs">
              You're all caught up! We'll notify you when there are updates to your reported issues.
            </p>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm divide-y divide-border">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => {
                  if (!notification.read) {
                    readMutation.mutate(notification.id);
                  }
                  if (notification.issueId) {
                    router.push(getIssueUrl(notification.issueId));
                  }
                }}
                className={`flex items-start gap-4 px-5 py-4 hover:bg-secondary/40 transition-colors cursor-pointer group relative ${
                  !notification.read ? 'bg-primary/5' : ''
                }`}
              >
                {/* Unread indicator dot */}
                {!notification.read && (
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 w-2 h-2 bg-primary rounded-full" />
                )}

                {/* Bell Icon Container */}
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  !notification.read ? 'bg-primary/15 text-primary' : 'bg-secondary text-muted-foreground'
                }`}>
                  <Bell className="w-4 h-4" />
                </div>

                {/* Message Content */}
                <div className="flex-1 min-w-0">
                  <p className={`text-[14px] leading-relaxed text-foreground ${
                    !notification.read ? 'font-semibold' : 'font-normal'
                  }`}>
                    {notification.message}
                  </p>

                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-2">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{formatDate(notification.createdAt)}</span>
                  </div>
                </div>

                {/* Individual check action for unread */}
                {!notification.read && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      readMutation.mutate(notification.id);
                    }}
                    className="p-1 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
