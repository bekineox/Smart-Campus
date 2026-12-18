'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Bell, Check, CheckCheck, Clock, Trash2 } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { PaginationBar } from '@/components/ui/pagination-bar';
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

interface PaginatedNotificationsResponse {
  data: NotificationItem[];
  meta: {
    total: number;
    unreadCount: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface NotificationsPageClientProps {
  getIssueUrl: (issueId: string) => string;
}

const PAGE_LIMIT = 20;

function NotificationRow({
  notification,
  getIssueUrl,
  onMarkRead,
  onDelete,
  onNavigate,
}: {
  notification: NotificationItem;
  getIssueUrl: (issueId: string) => string;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  onNavigate?: (issueId: string) => void;
}) {
  const href = notification.issueId ? getIssueUrl(notification.issueId) : null;

  return (
    <div
      className={cn(
        'group flex items-start gap-3.5 px-5 py-4 transition-colors',
        !notification.read ? 'bg-[var(--accent-signal-soft)]/50 hover:bg-[var(--accent-signal-soft)]' : 'hover:bg-secondary/35'
      )}
    >
      <div
        className={cn(
          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border',
          !notification.read
            ? 'border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] text-[var(--accent-signal-foreground)]'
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

        <div className="flex flex-wrap items-center gap-3 text-[12px] tabular-nums text-muted-foreground">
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

      <div className="flex items-center gap-1.5 shrink-0">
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
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onDelete(notification.id)}
          className="h-8 w-8 text-muted-foreground opacity-80 transition-opacity hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
          title="Delete notification"
          aria-label="Delete notification"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function NotificationsPageClient({ getIssueUrl }: NotificationsPageClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const { data: responsePayload, isLoading } = useQuery<
    PaginatedNotificationsResponse | NotificationItem[]
  >({
    queryKey: ['notifications', 'paginated', currentPage, filter],
    queryFn: async () => {
      const response = await fetchWithAuth(
        `/api/notifications?paginated=true&page=${currentPage}&limit=${PAGE_LIMIT}&filter=${filter}`,
        { credentials: 'include' }
      );
      if (!response.ok) {
        if (response.status === 401) {
          router.push('/login');
        }
        throw new Error('Failed to fetch notifications');
      }
      return response.json();
    },
  });

  const normalized: PaginatedNotificationsResponse = Array.isArray(responsePayload)
    ? (() => {
        const unreadCount = responsePayload.filter((n) => !n.read).length;
        const filtered =
          filter === 'unread' ? responsePayload.filter((n) => !n.read) : responsePayload;
        return {
          data: filtered,
          meta: {
            total: filtered.length,
            unreadCount,
            page: currentPage,
            limit: PAGE_LIMIT,
            totalPages: Math.max(1, Math.ceil(filtered.length / PAGE_LIMIT)),
          },
        };
      })()
    : responsePayload ?? {
        data: [],
        meta: {
          total: 0,
          unreadCount: 0,
          page: currentPage,
          limit: PAGE_LIMIT,
          totalPages: 0,
        },
      };

  const notifications = normalized.data;
  const meta = normalized.meta;

  const invalidateAllNotificationQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const readMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetchWithAuth(`/api/notifications/${id}/read`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to mark as read');
      return response.json();
    },
    onSuccess: invalidateAllNotificationQueries,
  });

  const markAllMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth('/api/notifications/read-all', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to mark all as read');
      return response.json();
    },
    onSuccess: invalidateAllNotificationQueries,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetchWithAuth(`/api/notifications/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to delete notification');
      return response.json();
    },
    onSuccess: invalidateAllNotificationQueries,
  });

  const clearReadMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth('/api/notifications?readOnly=true', {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to clear read notifications');
      return response.json();
    },
    onSuccess: () => {
      setCurrentPage(1);
      invalidateAllNotificationQueries();
    },
  });

  const unreadNotifications = notifications.filter((n) => !n.read);
  const earlierNotifications = notifications.filter((n) => n.read);
  const unreadCount = meta.unreadCount;
  const hasReadItems = earlierNotifications.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar title="Notifications" />

      <PageContainer size="narrow">
        <PageHeader>
          <div>
            <PageHeaderHeading>Notifications</PageHeaderHeading>
            <PageHeaderDescription>
              Updates on reported campus issues, status transitions, and campus announcements.
            </PageHeaderDescription>
          </div>

          <PageHeaderActions>
            {unreadCount > 0 && (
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
            )}
            {hasReadItems && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => clearReadMutation.mutate()}
                disabled={clearReadMutation.isPending}
                className="h-9 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="mr-1.5 h-4 w-4" />
                Clear read
              </Button>
            )}
          </PageHeaderActions>
        </PageHeader>

        <div
          className="mb-5 flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Filter notifications"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => {
              setFilter('all');
              setCurrentPage(1);
            }}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer',
              filter === 'all'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'border border-border bg-card text-muted-foreground hover:bg-accent/50 hover:text-foreground'
            )}
          >
            All
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'unread'}
            onClick={() => {
              setFilter('unread');
              setCurrentPage(1);
            }}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer',
              filter === 'unread'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'border border-border bg-card text-muted-foreground hover:bg-accent/50 hover:text-foreground'
            )}
          >
            <span>Unread</span>
            {unreadCount > 0 && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.2 text-[12px] font-semibold tabular-nums',
                  filter === 'unread'
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : 'bg-secondary text-muted-foreground'
                )}
              >
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {isLoading ? (
          <CardSkeletonList count={4} columns="grid-cols-1" />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? 'No unread notifications' : 'All caught up'}
            description={
              filter === 'unread'
                ? 'Every notification has been read. Switch to All to review earlier updates.'
                : 'No notifications right now. We will alert you when there are updates on campus issues.'
            }
            action={
              filter === 'unread' ? (
                <Button type="button" variant="outline" size="sm" onClick={() => setFilter('all')}>
                  View all notifications
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void queryClient.invalidateQueries({ queryKey: ['notifications'] })}
                >
                  Refresh notifications
                </Button>
              )
            }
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
                        onDelete={(id) => deleteMutation.mutate(id)}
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
                        onDelete={(id) => deleteMutation.mutate(id)}
                      />
                    ))}
                  </CardContent>
                </Card>
              </section>
            )}

            <PaginationBar
              page={meta.page}
              totalPages={meta.totalPages}
              totalItems={meta.total}
              pageSize={meta.limit}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </PageContainer>
    </div>
  );
}
