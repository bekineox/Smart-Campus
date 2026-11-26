'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { CardSkeletonList } from '@/components/ui/feedback/loading-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatRelativeTime } from '@/lib/utils';
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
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

  const { data: notifications, isLoading } = useQuery<NotificationItem[]>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/notifications');
      if (!response.ok) {
        if (response.status === 401) {
          router.push('/login');
        }
        throw new Error('Failed to fetch notifications');
      }
      return response.json();
    },
  });

  const readMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetchWithAuth(`/api/notifications/${id}/read`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to mark as read');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: async () => {
      if (!notifications) return;
      const unread = notifications.filter((n) => !n.read);
      await Promise.all(
        unread.map((n) =>
          fetchWithAuth(`/api/notifications/${n.id}/read`, {
            method: 'POST',
          })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0;

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="Notifications" />

      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Activity & Alerts
            </p>
            <PageHeaderHeading className="mt-1">
              Notifications
            </PageHeaderHeading>
            <PageHeaderDescription>
              Updates on reported campus issues, status transitions, and campus announcements.
            </PageHeaderDescription>
          </div>

          {unreadCount > 0 && (
            <PageHeaderActions>
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAllMutation.mutate()}
                disabled={markAllMutation.isPending}
                className="h-9"
              >
                <CheckCheck className="mr-1.5 h-4 w-4" />
                Mark all read ({unreadCount})
              </Button>
            </PageHeaderActions>
          )}
        </PageHeader>

        {isLoading ? (
          <CardSkeletonList count={4} columns="grid-cols-1" />
        ) : !notifications || notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="All caught up"
            description="No notifications right now. We will alert you when there are updates on campus issues."
          />
        ) : (
          <Card className="py-0">
            <CardContent className="divide-y divide-border p-0">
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
                  className={`group relative flex items-start gap-4 px-5 py-4 transition-colors ${
                    notification.issueId ? 'cursor-pointer hover:bg-secondary/50' : ''
                  } ${!notification.read ? 'bg-primary/[0.03]' : ''}`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                      !notification.read
                        ? 'border-primary/25 bg-primary/10 text-primary'
                        : 'border-border bg-secondary text-muted-foreground'
                    }`}
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p
                        className={`text-[13.5px] leading-relaxed text-foreground ${
                          !notification.read ? 'font-semibold' : 'font-normal'
                        }`}
                      >
                        {notification.message}
                      </p>
                      {!notification.read && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />
                      )}
                    </div>

                    <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] tabular-nums text-muted-foreground">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{formatRelativeTime(notification.createdAt)}</span>
                    </div>
                  </div>

                  {!notification.read && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        readMutation.mutate(notification.id);
                      }}
                      className="rounded-md p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-secondary hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100"
                      title="Mark as read"
                      aria-label="Mark notification as read"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </PageContainer>
    </div>
  );
}
