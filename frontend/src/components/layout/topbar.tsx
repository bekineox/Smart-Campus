'use client';

/**
 * Topbar — Sticky Acrylic Global Header (`48px`) with breadcrumbs, `⌘K` Command Palette,
 * live SSE connection telemetry pill, notifications popover, and theme toggle.
 */

import { fetchWithAuth, logout } from '@/lib/api';
import { Bell, Search, User, LogOut, ChevronRight, Sun, Moon, CheckCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useSession } from '@/components/providers/session-provider';
import { useTheme } from '@/components/providers/theme-provider';
import { useNotificationStreamStatus } from '@/components/providers/notification-provider';
import { MobileMenuTrigger } from '@/components/layout/sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { ActiveAdvisoryBanner } from '@/features/notifications/components/ActiveAdvisoryBanner';
import { getNavigationForRole } from '@/lib/navigation.config';

interface TopbarProps {
  title?: string;
  subtitle?: string;
  searchQuery?: string;
  onSearchQueryChange?: (val: string) => void;
}

type Notification = {
  id: string;
  message: string;
  read: boolean;
  createdAt: string;
  issueId?: string;
};

export default function Topbar({ title, subtitle, searchQuery, onSearchQueryChange }: TopbarProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { user, role, isManager, roleBasePath } = useSession();
  const { theme, toggleTheme } = useTheme();
  const streamStatus = useNotificationStreamStatus();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const { data: notifications } = useQuery<Notification[]>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/notifications', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json();
    },
    enabled: !!user,
    staleTime: 60_000,
    refetchInterval: streamStatus === 'live' || streamStatus === 'polling' ? false : 30_000,
  });

  const unreadNotifications = notifications?.filter((n) => !n.read) ?? [];
  const unreadCount = unreadNotifications.length;

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetchWithAuth(`/api/notifications/${id}/read`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to mark notification as read');
      return res.json();
    },
    onMutate: (id: string) => {
      queryClient.setQueryData<Notification[]>(['notifications'], (old) =>
        old ? old.map((n) => (n.id === id ? { ...n, read: true } : n)) : old
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/notifications/read-all', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to mark all notifications as read');
      return res.json();
    },
    onSuccess: () => {
      queryClient.setQueryData<Notification[]>(['notifications'], (old) =>
        old ? old.map((n) => ({ ...n, read: true })) : []
      );
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const navConfig = getNavigationForRole(role, { isManager });

  const breadcrumbs = useMemo(() => {
    const labelMap = new Map<string, string>();
    labelMap.set(roleBasePath, navConfig.logoText);

    for (const group of navConfig.groups) {
      for (const item of group.items) {
        labelMap.set(item.href, item.label);
        if (item.children) {
          for (const child of item.children) {
            labelMap.set(child.href, child.label);
          }
        }
      }
    }
    labelMap.set(navConfig.settingsHref, 'Settings');
    labelMap.set(navConfig.profileHref, 'Profile');

    const segments = (pathname || '').split('/').filter(Boolean);
    const crumbs: { label: string; href: string }[] = [];

    crumbs.push({
      label: navConfig.logoText,
      href: `/${segments[0] ?? ''}`,
    });

    let currentPath = '';
    for (let i = 0; i < segments.length; i++) {
      currentPath += `/${segments[i]}`;
      if (i === 0) continue;

      const knownLabel = labelMap.get(currentPath);
      if (knownLabel) {
        crumbs.push({ label: knownLabel, href: currentPath });
      } else {
        const segment = segments[i];
        const isId = /^[0-9a-f-]{8,}$/i.test(segment) || /^\d+$/.test(segment);
        if (!isId) {
          const label = segment
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');
          crumbs.push({ label, href: currentPath });
        } else {
          crumbs.push({
            label: segment.length > 8 ? `${segment.slice(0, 8)}…` : segment,
            href: currentPath,
          });
        }
      }
    }

    return crumbs;
  }, [pathname, roleBasePath, navConfig]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const avatarInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';
  const settingsPath = `${roleBasePath}/profile`;

  const sseLabel =
    streamStatus === 'live'
      ? 'SSE Live'
      : streamStatus === 'polling'
        ? 'Sync'
        : streamStatus === 'connecting'
          ? 'Connecting'
          : null;

  return (
    <>
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-border bg-popover px-4 backdrop-blur-xl backdrop-saturate-150 shadow-[inset_0_1px_0_var(--specular-edge)] md:rounded-tl-xl md:px-6">
        {/* Left: Mobile menu + Breadcrumbs */}
        <div className="flex min-w-0 items-center gap-2.5">
          <MobileMenuTrigger />

          <nav className="flex min-w-0 items-center gap-1" aria-label="Breadcrumb">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <div key={crumb.href} className="flex min-w-0 items-center gap-1">
                  {idx > 0 && (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/55" />
                  )}
                  {isLast ? (
                    <span className="truncate text-[13px] font-semibold tracking-tight text-foreground">
                      {title && idx === breadcrumbs.length - 1 ? title : crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className="touch-target inline-flex items-center truncate text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </div>
              );
            })}
          </nav>

          {subtitle && (
            <p className="ml-2 hidden text-[12px] text-muted-foreground md:block">
              {subtitle}
            </p>
          )}
        </div>

        {/* Right: Live SSE pill + Command Palette + Search + Theme + Notifications + User */}
        <div className="flex items-center gap-1.5">
          {sseLabel && (
            <span
              className="hidden items-center gap-1.5 rounded-md border border-border bg-card/60 px-2 py-1 font-mono text-[12px] font-medium text-muted-foreground lg:inline-flex"
              title={`Real-time notification stream: ${sseLabel}`}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  streamStatus === 'live'
                    ? 'bg-emerald-500 motion-safe:animate-pulse'
                    : streamStatus === 'connecting'
                      ? 'bg-[var(--accent-signal)] motion-safe:animate-pulse'
                      : 'bg-amber-500'
                )}
                aria-hidden="true"
              />
              {sseLabel}
            </span>
          )}

          <CommandPalette />

          {onSearchQueryChange && (
            <div className="relative hidden md:block">
              <Search className="absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Filter..."
                className="h-8 w-48 rounded-md bg-card/70 pl-8 text-[13px]"
                value={searchQuery || ''}
                onChange={(e) => onSearchQueryChange(e.target.value)}
              />
            </div>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="touch-icon flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-[var(--sidebar-item-hover)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Notification Bell with Acrylic Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="touch-icon relative flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-[var(--sidebar-item-hover)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Notifications"
              aria-label={`Notifications${unreadCount > 0 ? ` — ${unreadCount} unread` : ''}`}
              aria-expanded={isNotifOpen}
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 font-mono text-[12px] leading-none font-semibold text-white ring-2 ring-background">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div className="acrylic-surface absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-lg">
                <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[13px] font-semibold text-foreground">Notifications</h3>
                    {unreadCount > 0 && (
                      <span className="rounded-md border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-1.5 py-0.5 font-mono text-[12px] font-medium text-[var(--accent-signal-foreground)]">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllReadMutation.mutate()}
                      disabled={markAllReadMutation.isPending}
                      className="touch-target inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-signal-foreground)] hover:underline disabled:opacity-50"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-border">
                  {!notifications || notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <Bell className="mx-auto mb-2 h-6 w-6 text-muted-foreground/40" />
                      <p className="text-[13px] text-muted-foreground">No notifications yet</p>
                    </div>
                  ) : (
                    notifications.slice(0, 5).map((notif) => (
                      <Link
                        key={notif.id}
                        href={notif.issueId ? `${roleBasePath}/issues/${notif.issueId}` : `${roleBasePath}/notifications`}
                        onClick={() => {
                          if (!notif.read) {
                            markReadMutation.mutate(notif.id);
                          }
                          setIsNotifOpen(false);
                        }}
                        className={cn(
                          'touch-target flex items-start gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-[var(--sidebar-item-hover)]',
                          !notif.read && 'bg-[var(--accent-signal-soft)]/50',
                        )}
                      >
                        <div className="mt-1.5 shrink-0">
                          <div
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              notif.read ? 'bg-muted-foreground/35' : 'bg-[var(--accent-signal)]',
                            )}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              'truncate text-[13px] leading-snug',
                              notif.read ? 'text-muted-foreground' : 'font-medium text-foreground',
                            )}
                          >
                            {notif.message}
                          </p>
                          <p className="mt-0.5 font-mono text-[12px] text-muted-foreground">
                            {formatRelativeTime(notif.createdAt)}
                          </p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
                <div className="border-t border-border px-3.5 py-2">
                  <Link
                    href={`${roleBasePath}/notifications`}
                    onClick={() => setIsNotifOpen(false)}
                    className="touch-target inline-flex items-center text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    View all notifications →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* User Avatar with Acrylic Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="touch-icon flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card font-mono text-[12px] font-semibold text-foreground transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="User Menu"
              aria-label="User menu"
              aria-expanded={isUserMenuOpen}
            >
              {avatarInitial}
            </button>

            {isUserMenuOpen && (
              <div className="acrylic-surface absolute right-0 z-50 mt-2 w-52 rounded-lg py-1">
                <div className="border-b border-border px-3 py-2">
                  <p className="truncate text-[13px] font-medium text-foreground">{user?.name || 'Loading...'}</p>
                  <p className="truncate font-mono text-[12px] text-muted-foreground">{user?.email || 'Loading...'}</p>
                </div>
                <div className="py-1">
                  <Link
                    href={settingsPath}
                    onClick={() => setIsUserMenuOpen(false)}
                    className="touch-target flex items-center gap-2 px-3 py-1.5 text-[13px] text-foreground transition-colors hover:bg-[var(--sidebar-item-hover)]"
                  >
                    <User className="h-3.5 w-3.5 text-muted-foreground" /> Profile &amp; Settings
                  </Link>
                </div>
                <div className="border-t border-border py-1">
                  <button
                    onClick={async () => {
                      setIsUserMenuOpen(false);
                      await logout();
                    }}
                    className="touch-target flex w-full items-center gap-2 px-3 py-1.5 text-[13px] text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>
      <ActiveAdvisoryBanner />
    </>
  );
}

function formatRelativeTime(dateString: string): string {
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const diff = Math.max(0, now - then);

  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Date(dateString).toLocaleDateString();
}
