'use client';

/**
 * Topbar — Global header bar with breadcrumbs, search, notifications, and user menu.
 *
 * Architecture:
 *  - Uses `useSession()` for user data (no independent fetch)
 *  - Breadcrumbs derived from current pathname + navigation config
 *  - Notification bell with dropdown panel (not a page redirect)
 *  - Mobile hamburger trigger for the sidebar drawer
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
import { MobileMenuTrigger } from '@/components/layout/sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { ActiveAdvisoryBanner } from '@/features/notifications/components/ActiveAdvisoryBanner';
import { getNavigationForRole } from '@/lib/navigation.config';

// ─── Types ───────────────────────────────────────────────────────────────────

interface TopbarProps {
  /** Override page title (used when breadcrumbs alone aren't sufficient) */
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

// ─── Topbar Component ────────────────────────────────────────────────────────

export default function Topbar({ title, subtitle, searchQuery, onSearchQueryChange }: TopbarProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { user, role, isManager, roleBasePath } = useSession();
  const { theme, toggleTheme } = useTheme();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // ─── Notifications Query ─────────────────────────────────────────────────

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
    refetchInterval: 30000,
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

  // ─── Breadcrumbs ─────────────────────────────────────────────────────────

  const navConfig = getNavigationForRole(role, { isManager });

  const breadcrumbs = useMemo(() => {
    // Build a label map from the navigation config
    const labelMap = new Map<string, string>();
    labelMap.set(roleBasePath, navConfig.logoText);

    for (const group of navConfig.groups) {
      for (const item of group.items) {
        labelMap.set(item.href, item.label);
      }
    }
    labelMap.set(navConfig.settingsHref, 'Settings');
    labelMap.set(navConfig.profileHref, 'Profile');

    // Construct breadcrumbs from the pathname and navigation config
    const segments = (pathname || '').split('/').filter(Boolean);
    const crumbs: { label: string; href: string }[] = [];

    // First crumb: portal name
    crumbs.push({
      label: navConfig.logoText,
      href: `/${segments[0] ?? ''}`,
    });

    // Build subsequent crumbs
    let currentPath = '';
    for (let i = 0; i < segments.length; i++) {
      currentPath += `/${segments[i]}`;

      // Skip the base role segment (already added as portal name)
      if (i === 0) continue;

      const knownLabel = labelMap.get(currentPath);
      if (knownLabel) {
        crumbs.push({ label: knownLabel, href: currentPath });
      } else {
        // For dynamic segments (IDs, slugs), show a cleaned version
        const segment = segments[i];
        // Check if it looks like an ID (UUID-ish or numeric)
        const isId = /^[0-9a-f-]{8,}$/i.test(segment) || /^\d+$/.test(segment);
        if (!isId) {
          // Convert kebab-case to Title Case
          const label = segment
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');
          crumbs.push({ label, href: currentPath });
        } else {
          // Show truncated ID
          crumbs.push({
            label: segment.length > 8 ? `${segment.slice(0, 8)}…` : segment,
            href: currentPath,
          });
        }
      }
    }

    return crumbs;
  }, [pathname, role, isManager, roleBasePath, navConfig]);

  // ─── Close menus on outside click ────────────────────────────────────────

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

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/80 bg-card px-4 md:px-6">
      {/* Left: Mobile menu + Breadcrumbs or Title */}
      <div className="flex items-center gap-3 min-w-0">
        <MobileMenuTrigger />

        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1 min-w-0" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <div key={crumb.href} className="flex items-center gap-1 min-w-0">
                {idx > 0 && (
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
                )}
                {isLast ? (
                  <span className="text-[14px] font-semibold text-foreground truncate">
                    {title && idx === breadcrumbs.length - 1 ? title : crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="text-[14px] text-muted-foreground hover:text-foreground transition-colors truncate"
                  >
                    {crumb.label}
                  </Link>
                )}
              </div>
            );
          })}
        </nav>

        {subtitle && (
          <p className="text-[12px] text-muted-foreground hidden md:block ml-2">
            {subtitle}
          </p>
        )}
      </div>

      {/* Right: Command Palette + Search + Notifications + User */}
      <div className="flex items-center gap-2">
        <CommandPalette />

        {/* Optional Page Search */}
        {onSearchQueryChange && (
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="pl-9 w-56 h-8 text-[13px] bg-secondary border-border/60 focus:bg-card focus:border-ring rounded-lg"
              value={searchQuery || ''}
              onChange={(e) => onSearchQueryChange(e.target.value)}
            />
          </div>
        )}

        {/* Color Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-accent/70 transition-colors text-muted-foreground hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <Sun className="w-[17px] h-[17px]" />
          ) : (
            <Moon className="w-[17px] h-[17px]" />
          )}
        </button>

        {/* Notification Bell with Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="relative w-8 h-8 rounded-lg flex items-center justify-center hover:bg-accent/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            title="Notifications"
            aria-label={`Notifications${unreadCount > 0 ? ` — ${unreadCount} unread` : ''}`}
            aria-expanded={isNotifOpen}
          >
            <Bell className="w-[18px] h-[18px] text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] flex items-center justify-center bg-primary text-[10px] font-bold text-primary-foreground rounded-full px-1 ring-2 ring-card">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown Panel */}
          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl shadow-card-hover bg-popover border border-border z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-[14px] font-semibold text-foreground">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="text-[11px] font-medium text-accent-foreground bg-accent px-2 py-0.5 rounded-full">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllReadMutation.mutate()}
                    disabled={markAllReadMutation.isPending}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline disabled:opacity-50"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {(!notifications || notifications.length === 0) ? (
                  <div className="px-4 py-8 text-center">
                    <Bell className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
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
                        'flex items-start gap-3 px-4 py-3 hover:bg-secondary/60 transition-colors border-b border-border/40 last:border-0',
                        !notif.read && 'bg-accent/35',
                      )}
                    >
                      <div className="mt-1.5 shrink-0">
                        <div
                          className={cn(
                            'w-2 h-2 rounded-full',
                            notif.read ? 'bg-muted-foreground/30' : 'bg-primary',
                          )}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          'text-[13px] leading-snug truncate',
                          notif.read ? 'text-muted-foreground' : 'text-foreground font-medium',
                        )}>
                          {notif.message}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {formatRelativeTime(notif.createdAt)}
                        </p>
                      </div>
                    </Link>
                  ))
                )}
              </div>
              <div className="px-4 py-2.5 border-t border-border/40">
                <Link
                  href={`${roleBasePath}/notifications`}
                  onClick={() => setIsNotifOpen(false)}
                  className="text-[12px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  View all notifications →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar with Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="w-8 h-8 rounded-full bg-accent ring-1 ring-primary/15 flex items-center justify-center text-[12px] font-semibold text-accent-foreground hover:ring-2 hover:ring-ring/45 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            title="User Menu"
            aria-label="User menu"
            aria-expanded={isUserMenuOpen}
          >
            {avatarInitial}
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl shadow-card-hover bg-popover border border-border py-1 z-50">
              <div className="px-3 py-2.5 border-b border-border/40">
                <p className="text-[13px] font-medium text-foreground truncate">{user?.name || 'Loading...'}</p>
                <p className="text-[11px] text-muted-foreground truncate">{user?.email || 'Loading...'}</p>
              </div>
              <div className="py-1">
                <Link
                  href={settingsPath}
                  onClick={() => setIsUserMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 text-[13px] text-foreground hover:bg-[var(--sidebar-item-hover)] hover:text-accent-foreground transition-colors"
                >
                  <User className="w-4 h-4 text-muted-foreground" /> Profile & Settings
                </Link>
              </div>
              <div className="py-1 border-t border-border/40">
                <button
                  onClick={async () => {
                    setIsUserMenuOpen(false);
                    await logout();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-[13px] text-rose-600 hover:bg-rose-500/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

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
