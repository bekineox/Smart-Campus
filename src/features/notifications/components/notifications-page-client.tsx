'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Bell, Check, CheckCheck, Clock } from 'lucide-react';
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
import { cn, formatRelativeTime } from '@/lib/utils';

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

function NotificationRow({
  notification,
  getIssueUrl,
  onMarkRead,
  onNavigate,
}: {
  notification: NotificationItem;
  getIssueUrl: (issueId: string) => string;
  onMarkRead: (id: string) => void;
  onNavigate?: (issueId: string) => void;
}) {
  const href = notification.issueId ? getIssueUrl(notification.issueId) : null;

  return (
    <div
      className={cn(
        'group flex items-start gap-3.5 px-5 py-4 transition-colors',
        !notification.read ? 'bg-[var(--surface-mint)]/35 hover:bg-[var(--surface-mint)]/55' : 'hover:bg-secondary/35'
      )}
    >
      <div
        className={cn(
          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border',
          !notification.read
            ? 'border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)] text-primary dark:border-primary/30 dark:bg-primary/15 dark:text-[#7FE0C7]'
            : 'border-border bg-secondary/70 text-muted-foreground'
        )}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        {href ? (
          <Link
            href={href}
            onClick={() => {
              if (!notification.read) {
                onMarkRead(notification.id);
              }
              onNavigate?.(notification.issueId!);
            }}
            className={cn(
              'block text-[13.5px] leading-relaxed text-foreground transition-colors hover:text-primary',
              !notification.read ? 'font-semibold' : 'font-normal'
            )}
          >
            {notification.message}
          </Link>
        ) : (
          <p
            className={cn(
              'text-[13.5px] leading-relaxed text-foreground',
              !notification.read ? 'font-semibold' : 'font-normal'
            )}
          >
            {notification.message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 text-[11.5px] tabular-nums text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {formatRelativeTime(notification.createdAt)}
          </span>
          {href && (
            <Link
              href={href}
              onClick={() => {
                if (!notification.read) {
                  onMarkRead(notification.id);
                }
              }}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              View issue
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {!notification.read && (
          <>
            <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onMarkRead(notification.id)}
              className="h-8 w-8 text-muted-foreground opacity-80 transition-opacity hover:bg-secondary hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
              title="Mark as read"
              aria-label="Mark notification as read"
            >
              <Check className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export function NotificationsPageClient({ getIssueUrl }: NotificationsPageClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery<NotificationItem[]>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/notifications', {
        credentials: 'include',
      });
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
        credentials: 'include',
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
      const unread = notifications.filter((n) => !n.read);
      await Promise.all(
        unread.map((n) =>
          fetchWithAuth(`/api/notifications/${n.id}/read`, {
            method: 'POST',
            credentials: 'include',
          })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadNotifications = notifications.filter((n) => !n.read);
  const earlierNotifications = notifications.filter((n) => n.read);
  const unreadCount = unreadNotifications.length;

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="Notifications" />

      <PageContainer size="narrow">
        <PageHeader>
          <div>
            <PageHeaderHeading>Notifications</PageHeaderHeading>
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
                Mark all as read ({unreadCount})
              </Button>
            </PageHeaderActions>
          )}
        </PageHeader>

        {isLoading ? (
          <CardSkeletonList count={4} columns="grid-cols-1" />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="All caught up"
            description="No notifications right now. We will alert you when there are updates on campus issues."
          />
        ) : (
          <div className="space-y-6">
            {unreadNotifications.length > 0 && (
              <section aria-labelledby="unread-notifications-heading" className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2
                    id="unread-notifications-heading"
                    className="text-[12px] font-semibold uppercase tracking-wider text-primary"
                  >
                    Unread ({unreadNotifications.length})
                  </h2>
                </div>
                <Card className="py-0 shadow-xs">
                  <CardContent className="divide-y divide-border/70 p-0">
                    {unreadNotifications.map((notification) => (
                      <NotificationRow
                        key={notification.id}
                        notification={notification}
                        getIssueUrl={getIssueUrl}
                        onMarkRead={(id) => readMutation.mutate(id)}
                      />
                    ))}
                  </CardContent>
                </Card>
              </section>
            )}

            {earlierNotifications.length > 0 && (
              <section aria-labelledby="earlier-notifications-heading" className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2
                    id="earlier-notifications-heading"
                    className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Earlier ({earlierNotifications.length})
                  </h2>
                </div>
                <Card className="py-0 shadow-xs">
                  <CardContent className="divide-y divide-border/70 p-0">
                    {earlierNotifications.map((notification) => (
                      <NotificationRow
                        key={notification.id}
                        notification={notification}
                        getIssueUrl={getIssueUrl}
                        onMarkRead={(id) => readMutation.mutate(id)}
                      />
                    ))}
                  </CardContent>
                </Card>
              </section>
            )}
          </div>
        )}
      </PageContainer>
    </div>
  );
}
