'use client';

/**
 * Topbar — Floating Pill Navigation Bar (Warm Stone & Ink Pill UI).
 *
 * Unified desktop navigation shell for Union Studio, Staff, Admin, and Student portals.
 * Features a brand lockup on the left, a centered floating pill navigation container
 * with solid ink active pill, and a compact utility cluster on the right
 * (Command Palette search pill, theme toggle, notification bell with badge, avatar, primary CTA).
 */

import { fetchWithAuth, logout } from '@/lib/api';
import {
  ArrowUpRight,
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  Globe,
  LayoutGrid,
  LogOut,
  Moon,
  Plus,
  Search,
  Sun,
  User,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useSession } from '@/components/providers/session-provider';
import { useTheme } from '@/components/providers/theme-provider';
import { useNotificationStreamStatus } from '@/components/providers/notification-provider';
import { MobileMenuTrigger } from '@/components/layout/sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';
import { ActiveAdvisoryBanner } from '@/features/notifications/components/ActiveAdvisoryBanner';
import {
  getNavigationForRole,
  isRouteActive,
  PORTAL_HOME_BY_ROLE,
  type NavItem,
} from '@/lib/navigation.config';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/modal';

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

type PillNavEntry = {
  id: string;
  label: string;
  href?: string;
  icon: NavItem['icon'];
  exact?: boolean;
  badge?: number;
  items?: NavItem[];
};

const COMPACT_LABEL_MAP: Record<string, string> = {
  'Studio Overview': 'Overview',
  'Pages & Photos': 'Pages & Photos',
  'Newsroom Dispatch': 'Newsroom',
  'Activities & Gallery': 'Activities',
  'Clubs & Proposals': 'Clubs',
  'Leadership Roster': 'Leadership',
  'Scholarships & Inbox': 'Scholarships',
  'Routing & SLA': 'Routing',
  'Preventive Care': 'Preventive',
  'QR Room Stickers': 'QR Stickers',
  'Department Analytics': 'Analytics',
  'My Analytics': 'Analytics',
  'Team & Workload': 'Team',
  'Report Issue': 'Report',
  'All Issues': 'Issues',
  'Saved Issues': 'Saved',
  'Notifications': 'Alerts',
};

function shortenLabel(label: string): string {
  return COMPACT_LABEL_MAP[label] ?? label;
}

function buildPillNavEntries(
  effectiveRole: string,
  navItems: NavItem[],
  unreadCount: number,
): { primary: PillNavEntry[]; overflow: NavItem[] } {
  const normalized = effectiveRole.toUpperCase();

  if (normalized === 'UNION_PRESIDENT') {
    const pagesGroupItems = navItems.filter((item) =>
      item.href.startsWith('/union-studio/pages'),
    );
    const orderedHrefs = [
      '/union-studio',
      '/union-studio/news',
      '/union-studio/activities',
      '/union-studio/clubs',
      '/union-studio/leadership',
      '/union-studio/opportunities',
    ];
    const byHref = new Map(navItems.map((i) => [i.href, i]));
    const overview = byHref.get('/union-studio');
    const primary: PillNavEntry[] = [];

    if (overview) {
      primary.push({
        id: 'studio-overview',
        label: 'Overview',
        href: overview.href,
        icon: overview.icon,
        exact: true,
      });
    }
    if (pagesGroupItems.length > 0) {
      // Put "Pages & Photos" overview first inside the dropdown
      const allPages = byHref.get('/union-studio/pages');
      const restPages = pagesGroupItems.filter((i) => i.href !== '/union-studio/pages');
      primary.push({
        id: 'studio-pages',
        label: 'Pages',
        icon: allPages?.icon ?? LayoutGrid,
        items: allPages ? [allPages, ...restPages] : restPages,
      });
    }
    for (const href of orderedHrefs.slice(1)) {
      const item = byHref.get(href);
      if (item) {
        primary.push({
          id: href,
          label: shortenLabel(item.label),
          href: item.href,
          icon: item.icon,
          exact: item.exact,
        });
      }
    }
    return { primary, overflow: [] };
  }

  if (normalized === 'ADMIN') {
    const primaryHrefs = new Set([
      '/admin/dashboard',
      '/admin/issues',
      '/admin/assignments',
      '/admin/departments',
      '/admin/users',
      '/admin/analytics',
    ]);
    const primary: PillNavEntry[] = [];
    const overflow: NavItem[] = [];

    for (const item of navItems) {
      if (primaryHrefs.has(item.href)) {
        primary.push({
          id: item.href,
          label: shortenLabel(item.label),
          href: item.href,
          icon: item.icon,
          exact: item.exact,
        });
      } else {
        overflow.push(item);
      }
    }
    return { primary, overflow };
  }

  // STAFF and STUDENT fit cleanly in the floating pill bar
  const maxDirect = normalized === 'STAFF' ? 6 : 6;
  const primary: PillNavEntry[] = [];
  const overflow: NavItem[] = [];

  for (const item of navItems) {
    if (primary.length < maxDirect) {
      primary.push({
        id: item.href,
        label: shortenLabel(item.label),
        href: item.href,
        icon: item.icon,
        exact: item.exact,
        badge:
          item.href.endsWith('/notifications') && unreadCount > 0
            ? unreadCount
            : undefined,
      });
    } else {
      overflow.push(item);
    }
  }
  return { primary, overflow };
}

function PillDropdown({
  label,
  icon: Icon,
  items,
  pathname,
  isActive,
}: {
  label: string;
  icon: NavItem['icon'];
  items: NavItem[];
  pathname: string;
  isActive: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          isActive
            ? 'bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(17,17,16,0.16)]'
            : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground',
        )}
        aria-expanded={open}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
        <ChevronDown
          className={cn(
            'h-3 w-3 shrink-0 opacity-70 transition-transform duration-150',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </PopoverTrigger>
      <PopoverContent align="center" sideOffset={10} className="w-64 p-1.5 max-h-[75vh] overflow-y-auto">
        <div className="space-y-0.5">
          {items.map((item) => {
            const ItemIcon = item.icon;
            if (item.children && item.children.length > 0) {
              return (
                <div key={item.href} className="pt-1.5 first:pt-0">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {item.label}
                  </p>
                  {item.children.map((child) => {
                    const ChildIcon = child.icon;
                    const active = isRouteActive(pathname, child.href, child.exact);
                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors',
                          active
                            ? 'bg-primary text-primary-foreground'
                            : 'text-foreground hover:bg-secondary',
                        )}
                      >
                        <ChildIcon className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
                        <span className="truncate">{child.label}</span>
                      </Link>
                    );
                  })}
                </div>
              );
            }
            const active = isRouteActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-foreground hover:bg-secondary',
                )}
              >
                <ItemIcon className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default function Topbar({ searchQuery, onSearchQueryChange }: TopbarProps) {
  const pathname = usePathname() || '';
  const queryClient = useQueryClient();
  const { user, role, isManager, roleBasePath } = useSession();
  const { theme, toggleTheme } = useTheme();
  const streamStatus = useNotificationStreamStatus();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const isUnionStudioRoute =
    pathname === '/union-studio' || pathname.startsWith('/union-studio/');
  const effectiveNavRole =
    role === 'ADMIN' && isUnionStudioRoute ? 'UNION_PRESIDENT' : (role ?? 'STUDENT');
  const isUnionContext = effectiveNavRole === 'UNION_PRESIDENT';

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

  const navConfig = useMemo(
    () => getNavigationForRole(effectiveNavRole, { isManager }),
    [effectiveNavRole, isManager],
  );

  const flatNavItems = useMemo(
    () => navConfig.groups.flatMap((g) => g.items),
    [navConfig],
  );

  const { primary: primaryPills, overflow: overflowItems } = useMemo(
    () => buildPillNavEntries(effectiveNavRole, flatNavItems, unreadCount),
    [effectiveNavRole, flatNavItems, unreadCount],
  );

  const isOverflowActive = useMemo(
    () =>
      overflowItems.some(
        (item) =>
          isRouteActive(pathname, item.href, item.exact) ||
          Boolean(item.children?.some((c) => isRouteActive(pathname, c.href, c.exact))),
      ),
    [overflowItems, pathname],
  );

  const avatarInitials = useMemo(() => {
    if (!user?.name) return 'U';
    const parts = user.name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
    }
    return user.name.slice(0, 2).toUpperCase();
  }, [user?.name]);

  const homeHref =
    PORTAL_HOME_BY_ROLE[effectiveNavRole as keyof typeof PORTAL_HOME_BY_ROLE] ??
    roleBasePath;

  const settingsPath = `${roleBasePath}/profile`;

  const primaryCta = useMemo(() => {
    if (isUnionContext) {
      return {
        label: 'New',
        href: '/union-studio/news',
        icon: Plus,
        external: false,
      };
    }
    if (effectiveNavRole === 'ADMIN') {
      return {
        label: 'Assign',
        href: '/admin/assignments',
        icon: Plus,
        external: false,
      };
    }
    if (effectiveNavRole === 'STAFF') {
      return {
        label: 'Queue',
        href: '/department/issues',
        icon: Plus,
        external: false,
      };
    }
    return {
      label: 'New',
      href: '/student/report-issue',
      icon: Plus,
      external: false,
    };
  }, [effectiveNavRole, isUnionContext]);

  const CtaIcon = primaryCta.icon;

  return (
    <>
      <header className="sticky top-0 z-30 bg-background/90 px-4 pt-3 pb-2.5 backdrop-blur-md sm:px-6 lg:px-8 print:hidden">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3">
          {/* Left: Mobile Drawer Trigger + Brand Lockup */}
          <div className="flex min-w-0 shrink-0 items-center gap-2.5">
            <MobileMenuTrigger />

            <Link
              href={homeHref}
              className="inline-flex shrink-0 items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`Smart Campus — ${navConfig.logoText}`}
            >
              <SmartCampusLogo
                size="sm"
                tone="primary"
                title="Smart Campus"
                subtitle={navConfig.logoText}
              />
            </Link>

            {role === 'ADMIN' && isUnionStudioRoute && (
              <Link
                href="/admin/dashboard"
                className="floating-pill hidden items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:bg-secondary xl:inline-flex"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin</span>
              </Link>
            )}
          </div>

          {/* Center: Signature Floating White Pill Navigation Bar */}
          <nav
            aria-label="Primary portal navigation"
            className="floating-pill hidden min-w-0 items-center gap-0.5 rounded-full p-1 lg:flex"
          >
            {primaryPills.map((entry) => {
              const Icon = entry.icon;
              if (entry.items && entry.items.length > 0) {
                const isGroupActive = entry.items.some(
                  (item) =>
                    isRouteActive(pathname, item.href, item.exact) ||
                    Boolean(
                      item.children?.some((child) =>
                        isRouteActive(pathname, child.href, child.exact),
                      ),
                    ),
                );
                return (
                  <PillDropdown
                    key={entry.id}
                    label={entry.label}
                    icon={Icon}
                    items={entry.items}
                    pathname={pathname}
                    isActive={isGroupActive}
                  />
                );
              }

              const active = entry.href
                ? isRouteActive(pathname, entry.href, entry.exact)
                : false;

              return (
                <Link
                  key={entry.id}
                  href={entry.href!}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(17,17,16,0.16)]'
                      : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground',
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{entry.label}</span>
                  {entry.badge !== undefined && entry.badge > 0 && (
                    <span
                      className={cn(
                        'ml-0.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[11px] font-semibold tabular-nums leading-none',
                        active
                          ? 'bg-white/20 text-primary-foreground'
                          : 'bg-secondary text-foreground',
                      )}
                    >
                      {entry.badge > 9 ? '9+' : entry.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {overflowItems.length > 0 && (
              <PillDropdown
                label="More"
                icon={LayoutGrid}
                items={overflowItems}
                pathname={pathname}
                isActive={isOverflowActive}
              />
            )}
          </nav>

          {/* Right: Search Pill + Theme Circle + Bell Circle + Avatar Circle + Primary CTA Pill */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <CommandPalette />

            {onSearchQueryChange && (
              <div className="relative hidden xl:block">
                <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Filter..."
                  className="floating-pill h-9.5 w-44 rounded-full pl-8.5 text-[13px]"
                  value={searchQuery || ''}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                />
              </div>
            )}

            {/* Theme Toggle Circle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="floating-pill touch-icon flex h-9.5 w-9.5 items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Notification Bell Circle (turns solid ink when unread > 0 like reference UI) */}
            <Popover open={isNotifOpen} onOpenChange={setIsNotifOpen}>
              <PopoverTrigger
                className={cn(
                  'touch-icon relative flex h-9.5 w-9.5 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  unreadCount > 0
                    ? 'bg-primary text-primary-foreground shadow-[0_2px_8px_rgba(17,17,16,0.18)] hover:bg-[var(--primary-hover)]'
                    : 'floating-pill text-foreground hover:bg-secondary',
                )}
                title="Notifications"
                aria-label={`Notifications${unreadCount > 0 ? ` — ${unreadCount} unread` : ''}`}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border-2 border-background bg-card px-1 text-[10.5px] leading-none font-bold tabular-nums text-foreground">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </PopoverTrigger>

              <PopoverContent align="end" sideOffset={10} className="w-80 overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[13.5px] font-semibold text-foreground">Notifications</h3>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllReadMutation.mutate()}
                      disabled={markAllReadMutation.isPending}
                      className="touch-target inline-flex items-center gap-1 text-[12px] font-medium text-foreground hover:underline disabled:opacity-50"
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
                          'touch-target flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-secondary/60',
                          !notif.read && 'bg-secondary/45',
                        )}
                      >
                        <div className="mt-1.5 shrink-0">
                          <div
                            className={cn(
                              'h-2 w-2 rounded-full',
                              notif.read ? 'bg-muted-foreground/30' : 'bg-primary',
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
                          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                            {formatRelativeTime(notif.createdAt)}
                          </p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
                <div className="border-t border-border px-4 py-2.5">
                  <Link
                    href={`${roleBasePath}/notifications`}
                    onClick={() => setIsNotifOpen(false)}
                    className="touch-target inline-flex items-center text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    View all notifications →
                  </Link>
                </div>
              </PopoverContent>
            </Popover>

            {/* User Initials Circle Avatar */}
            <Popover open={isUserMenuOpen} onOpenChange={setIsUserMenuOpen}>
              <PopoverTrigger
                className="floating-pill touch-icon flex h-9.5 w-9.5 items-center justify-center rounded-full text-[12px] font-semibold tracking-tight text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title="User Menu"
                aria-label="User menu"
              >
                {avatarInitials}
              </PopoverTrigger>

              <PopoverContent align="end" sideOffset={10} className="w-56 overflow-hidden p-1.5">
                <div className="border-b border-border px-3 py-2.5">
                  <p className="truncate text-[13px] font-semibold text-foreground">{user?.name || 'Loading...'}</p>
                  <p className="truncate text-[12px] text-muted-foreground">{user?.email || 'Loading...'}</p>
                </div>
                <div className="py-1 space-y-0.5">
                  {isUnionContext ? (
                    <Link
                      href="/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="touch-target flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] text-foreground transition-colors hover:bg-secondary"
                    >
                      <span className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                        View Public Site
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </Link>
                  ) : (
                    <Link
                      href={settingsPath}
                      onClick={() => setIsUserMenuOpen(false)}
                      className="touch-target flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] text-foreground transition-colors hover:bg-secondary"
                    >
                      <User className="h-3.5 w-3.5 text-muted-foreground" /> Profile &amp; Settings
                    </Link>
                  )}
                </div>
                <div className="border-t border-border pt-1">
                  <button
                    onClick={async () => {
                      setIsUserMenuOpen(false);
                      await logout();
                    }}
                    className="touch-target flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[13px] text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              </PopoverContent>
            </Popover>

            {/* Primary Solid Ink Pill CTA */}
            <Link
              href={primaryCta.href}
              className="hidden h-9.5 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground shadow-[0_1px_2px_rgba(17,17,16,0.16)] transition-colors hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
            >
              <CtaIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{primaryCta.label}</span>
            </Link>
          </div>
        </div>

        {/* Tablet Secondary Scrollable Floating Pill Bar (768px – 1023px) */}
        <div className="mx-auto mt-2.5 hidden w-full max-w-[1440px] md:flex lg:hidden">
          <nav
            aria-label="Portal sections"
            className="floating-pill flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full p-1"
          >
            {primaryPills.map((entry) => {
              const Icon = entry.icon;
              if (entry.items && entry.items.length > 0) {
                const isGroupActive = entry.items.some((item) =>
                  isRouteActive(pathname, item.href, item.exact),
                );
                return (
                  <PillDropdown
                    key={`tab-${entry.id}`}
                    label={entry.label}
                    icon={Icon}
                    items={entry.items}
                    pathname={pathname}
                    isActive={isGroupActive}
                  />
                );
              }
              const active = entry.href
                ? isRouteActive(pathname, entry.href, entry.exact)
                : false;
              return (
                <Link
                  key={`tab-${entry.id}`}
                  href={entry.href!}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground',
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{entry.label}</span>
                </Link>
              );
            })}
            {overflowItems.length > 0 && (
              <PillDropdown
                label="More"
                icon={LayoutGrid}
                items={overflowItems}
                pathname={pathname}
                isActive={isOverflowActive}
              />
            )}
          </nav>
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
