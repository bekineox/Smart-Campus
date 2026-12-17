'use client';

/**
 * Sidebar — Windows 11 Mica × Vercel Precision Navigation.
 *
 * - Sits directly on the Mica base canvas (`228px` expanded / `56px` collapsed)
 * - Active item features a subtle translucent pill fill + 3px Fluent Azure vertical indicator bar
 * - Popovers use Acrylic translucency with 1px specular rim
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  ChevronLeft,
  Globe,
  LogOut,
  User,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { logout } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useSession } from '@/components/providers/session-provider';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';
import {
  useSidebar,
  SIDEBAR_WIDTH,
  SIDEBAR_COLLAPSED_WIDTH,
} from '@/components/layout/sidebar-context';
import {
  getNavigationForRole,
  isRouteActive,
  SettingsIcon,
  type NavItem,
  type NavGroup,
} from '@/lib/navigation.config';

export default function Sidebar() {
  const pathname = usePathname();
  const { user, role, isManager } = useSession();
  const { collapsed, toggleCollapsed, isMobile, mobileOpen, setMobileOpen } = useSidebar();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isUnionStudioRoute = Boolean(
    pathname === '/union-studio' || pathname?.startsWith('/union-studio/'),
  );
  const isUnionContext = role === 'UNION_PRESIDENT' || isUnionStudioRoute;
  const effectiveNavRole =
    role === 'ADMIN' && isUnionStudioRoute ? 'UNION_PRESIDENT' : role;
  const config = getNavigationForRole(effectiveNavRole, { isManager });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
  };

  const sidebarContent = (
    <div className="flex flex-1 flex-col overflow-hidden bg-[var(--sidebar-bg)]">
      {/* Compact Brand Header */}
      <div
        className={cn(
          'flex h-12 shrink-0 items-center',
          collapsed && !isMobile ? 'justify-center px-2' : 'gap-2.5 px-3.5',
        )}
      >
        <SmartCampusLogo
          size="sm"
          tone="primary"
          subtitle={config.logoText}
          showText={!collapsed || isMobile}
        />
        {!isMobile && !collapsed && (
          <button
            onClick={toggleCollapsed}
            className="touch-icon ml-auto flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-[var(--sidebar-item-hover)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        )}
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="touch-icon ml-auto flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-[var(--sidebar-item-hover)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation + Footer */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <nav className="flex-1 space-y-4 overflow-y-auto py-3" role="navigation" aria-label="Main navigation">
          {role === 'ADMIN' && isUnionStudioRoute && (!collapsed || isMobile) && (
            <div className="px-2.5">
              <Link
                href="/admin/dashboard"
                className="touch-target flex items-center justify-between rounded-md border border-border bg-card px-2.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="truncate">Back to Admin Portal</span>
                <ChevronLeft className="h-3.5 w-3.5 shrink-0 text-[var(--accent-signal)]" aria-hidden="true" />
              </Link>
            </div>
          )}
          {config.groups.map((group) => (
            <NavGroupSection
              key={group.label}
              group={group}
              pathname={pathname}
              collapsed={collapsed && !isMobile}
            />
          ))}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-[var(--sidebar-border)]">
          <div className={cn('pt-2', collapsed && !isMobile ? 'px-1.5' : 'px-2.5')}>
            {isUnionContext ? (
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                title={collapsed && !isMobile ? 'View Public Website' : undefined}
                className={cn(
                  'group touch-target relative flex items-center gap-2.5 rounded-md py-1.5 text-[var(--sidebar-text)] transition-colors duration-150 hover:bg-[var(--sidebar-item-hover)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  collapsed && !isMobile ? 'justify-center px-0' : 'px-2.5',
                )}
              >
                <Globe className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-[var(--accent-signal)]" />
                {(!collapsed || isMobile) && (
                  <>
                    <span className="flex-1 truncate text-[13px] leading-none font-medium">
                      View Public Site
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
                  </>
                )}
                {collapsed && !isMobile && (
                  <div className="acrylic-surface pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-popover-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    View Public Website
                  </div>
                )}
              </Link>
            ) : (
              <NavLink
                item={{
                  label: 'Profile & Settings',
                  href: config.profileHref,
                  icon: SettingsIcon,
                }}
                pathname={pathname}
                collapsed={collapsed && !isMobile}
              />
            )}
          </div>

          {/* User Menu */}
          <div
            className={cn('px-2.5 pt-1.5 pb-2.5', collapsed && !isMobile && 'px-1.5')}
            ref={userMenuRef}
          >
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className={cn(
                  'group touch-target flex w-full items-center gap-2.5 rounded-md py-1.5 text-foreground transition-colors duration-150 hover:bg-[var(--sidebar-item-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  collapsed && !isMobile ? 'justify-center px-0' : 'px-2.5',
                )}
                title={collapsed && !isMobile ? user?.name ?? 'User' : undefined}
                aria-label="User menu"
                aria-expanded={userMenuOpen}
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border bg-card font-mono text-[12px] font-semibold text-foreground">
                  {user?.name?.charAt(0).toUpperCase() ?? 'U'}
                </div>
                {(!collapsed || isMobile) && (
                  <>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="truncate text-[13px] leading-tight font-medium text-foreground">
                        {user?.name ?? 'Loading...'}
                      </p>
                      <p className="truncate font-mono text-[12px] leading-tight text-muted-foreground">
                        {role === 'ADMIN'
                          ? 'Administrator'
                          : role === 'UNION_PRESIDENT'
                            ? 'Union President'
                            : role === 'STAFF'
                              ? 'Staff'
                              : 'Student'}
                      </p>
                    </div>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150',
                        userMenuOpen && 'rotate-180',
                      )}
                    />
                  </>
                )}

                {collapsed && !isMobile && (
                  <div className="acrylic-surface pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-popover-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    {user?.name ?? 'User'}
                  </div>
                )}
              </button>

              {userMenuOpen && (
                <div
                  className={cn(
                    'acrylic-surface absolute z-50 w-52 rounded-lg py-1',
                    collapsed && !isMobile
                      ? 'bottom-0 left-full ml-2'
                      : 'bottom-full left-0 mb-1.5',
                  )}
                >
                  <div className="border-b border-border px-3 py-2">
                    <p className="truncate text-[13px] font-medium text-foreground">{user?.name}</p>
                    <p className="truncate font-mono text-[12px] text-muted-foreground">{user?.email}</p>
                  </div>
                  <div className="py-1">
                    {!isUnionContext ? (
                      <Link
                        href={config.profileHref}
                        onClick={() => setUserMenuOpen(false)}
                        className="touch-target flex items-center gap-2 px-3 py-1.5 text-[13px] text-foreground transition-colors hover:bg-[var(--sidebar-item-hover)]"
                      >
                        <User className="h-3.5 w-3.5 text-muted-foreground" /> Profile &amp; Settings
                      </Link>
                    ) : (
                      <Link
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setUserMenuOpen(false)}
                        className="touch-target flex items-center gap-2 px-3 py-1.5 text-[13px] text-foreground transition-colors hover:bg-[var(--sidebar-item-hover)]"
                      >
                        <Globe className="h-3.5 w-3.5 text-muted-foreground" /> View Public Site
                      </Link>
                    )}
                  </div>
                  <div className="border-t border-border py-1">
                    <button
                      onClick={handleLogout}
                      className="touch-target flex w-full items-center gap-2 px-3 py-1.5 text-[13px] text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {collapsed && !isMobile && (
            <div className="px-1.5 pb-2">
              <button
                onClick={toggleCollapsed}
                className="flex w-full items-center justify-center rounded-md py-1.5 text-muted-foreground transition-colors duration-150 hover:bg-[var(--sidebar-item-hover)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <ChevronLeft className="h-3.5 w-3.5 rotate-180" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (!isMobile) {
    return (
      <aside
        className="fixed top-0 left-0 z-40 flex h-screen flex-col bg-[var(--sidebar-bg)] transition-[width] duration-200 ease-[var(--ease-fluent)]"
        style={{ width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH }}
        role="complementary"
        aria-label="Sidebar"
      >
        {sidebarContent}
      </aside>
    );
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] transition-opacity"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed top-0 left-0 z-50 flex h-screen flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] transition-transform duration-200 ease-[var(--ease-fluent)]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        style={{ width: SIDEBAR_WIDTH }}
        role="complementary"
        aria-label="Sidebar"
      >
        {sidebarContent}
      </aside>
    </>
  );
}

function NavGroupSection({
  group,
  pathname,
  collapsed,
}: {
  group: NavGroup;
  pathname: string;
  collapsed: boolean;
}) {
  const headingId = `sidebar-group-${group.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <section
      aria-labelledby={!collapsed ? headingId : undefined}
      aria-label={collapsed ? group.label : undefined}
      className={cn(collapsed ? 'px-1.5' : 'px-2.5')}
    >
      {!collapsed && (
        <h2
          id={headingId}
          className="mb-1 px-2.5 font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground"
        >
          {group.label}
        </h2>
      )}
      {collapsed && (
        <div className="mx-1.5 mb-1.5 h-px bg-border" role="presentation" />
      )}
      <ul role="list" className="space-y-0.5">
        {group.items.map((item) => (
          <li key={item.href}>
            {item.children && item.children.length > 0 ? (
              <CollapsibleNavItem
                item={item}
                pathname={pathname}
                collapsed={collapsed}
              />
            ) : (
              <NavLink
                item={item}
                pathname={pathname}
                collapsed={collapsed}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function CollapsibleNavItem({
  item,
  pathname,
  collapsed,
}: {
  item: NavItem;
  pathname: string;
  collapsed: boolean;
}) {
  const children = item.children ?? [];
  const hasActiveChild = children.some((child) =>
    isRouteActive(pathname, child.href, child.exact),
  );
  const [expanded, setExpanded] = useState(hasActiveChild);

  useEffect(() => {
    if (hasActiveChild) {
      setExpanded(true);
    }
  }, [hasActiveChild]);

  const Icon = item.icon;
  const firstChildHref = children[0]?.href ?? item.href;

  if (collapsed) {
    return (
      <Link
        href={firstChildHref}
        title={item.label}
        className={cn(
          'group touch-icon relative flex items-center justify-center rounded-md px-0 py-[7px] transition-[background-color,color] duration-150 ease-[var(--ease-fluent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          hasActiveChild
            ? 'bg-foreground/[0.06] font-semibold text-foreground'
            : 'text-[var(--sidebar-text)] hover:bg-[var(--sidebar-item-hover)] hover:text-foreground',
        )}
        aria-current={hasActiveChild ? 'page' : undefined}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-1/2 left-0 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent-signal)] transition-[opacity,transform] duration-150 ease-[var(--ease-fluent)]',
            hasActiveChild ? 'h-4 scale-y-100 opacity-100' : 'h-3 scale-y-50 opacity-0',
          )}
        />
        <Icon
          className={cn(
            'h-4 w-4 shrink-0 transition-colors duration-150',
            hasActiveChild
              ? 'text-[var(--accent-signal)]'
              : 'text-muted-foreground group-hover:text-foreground',
          )}
        />
        <div className="acrylic-surface pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-popover-foreground opacity-0 transition-opacity group-hover:opacity-100">
          {item.label}
        </div>
      </Link>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className={cn(
          'group touch-target relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-[7px] text-left transition-[background-color,color] duration-150 ease-[var(--ease-fluent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          hasActiveChild
            ? 'bg-foreground/[0.04] font-semibold text-foreground'
            : 'text-[var(--sidebar-text)] hover:bg-[var(--sidebar-item-hover)] hover:text-foreground',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-1/2 left-0 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent-signal)] transition-[opacity,transform] duration-150 ease-[var(--ease-fluent)]',
            hasActiveChild && !expanded ? 'h-4 scale-y-100 opacity-100' : 'h-3 scale-y-50 opacity-0',
          )}
        />
        <Icon
          className={cn(
            'h-4 w-4 shrink-0 transition-colors duration-150',
            hasActiveChild
              ? 'text-[var(--accent-signal)]'
              : 'text-muted-foreground group-hover:text-foreground',
          )}
        />
        <span className="flex-1 truncate text-[13px] leading-none">{item.label}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150 ease-[var(--ease-fluent)]',
            expanded && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <ul
          role="list"
          className="mt-0.5 ml-4 space-y-0.5 border-l border-border/80 pl-2"
        >
          {children.map((child) => (
            <li key={child.href}>
              <NavLink
                item={child}
                pathname={pathname}
                collapsed={false}
                nested
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NavLink({
  item,
  pathname,
  collapsed,
  nested = false,
}: {
  item: NavItem;
  pathname: string;
  collapsed: boolean;
  nested?: boolean;
}) {
  const active = isRouteActive(pathname, item.href, item.exact);
  const Icon = item.icon;
  const shortKeys = item.shortcut
    ? item.shortcut.replace(/\s+then\s+/i, ' ').split(/\s+/)
    : null;

  return (
      <Link
        href={item.href}
        title={collapsed ? item.label : undefined}
        className={cn(
          'group touch-target relative flex items-center gap-2.5 rounded-md transition-[background-color,color] duration-150 ease-[var(--ease-fluent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          nested ? 'py-[5.5px]' : 'py-[7px]',
          collapsed ? 'justify-center px-0' : 'px-2.5',
          active
            ? 'bg-foreground/[0.06] font-semibold text-foreground'
            : 'text-[var(--sidebar-text)] hover:bg-[var(--sidebar-item-hover)] hover:text-foreground',
        )}
        aria-current={active ? 'page' : undefined}
      >
      {/* Windows 11 Fluent 2 signature 3px vertical accent indicator pill */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-1/2 left-0 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent-signal)] transition-[opacity,transform] duration-150 ease-[var(--ease-fluent)]',
          active ? 'h-4 scale-y-100 opacity-100' : 'h-3 scale-y-50 opacity-0',
        )}
      />

      <Icon
        className={cn(
          'h-4 w-4 shrink-0 transition-colors duration-150',
          active
            ? 'text-[var(--accent-signal)]'
            : 'text-muted-foreground group-hover:text-foreground',
        )}
      />

      {!collapsed && (
        <span
          className={cn(
            'flex-1 truncate leading-none',
            nested ? 'text-[13px]' : 'text-[13px]',
          )}
        >
          {item.label}
        </span>
      )}

      {!collapsed && shortKeys && (
        <span className="hidden items-center gap-0.5 font-mono text-[12px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 lg:inline-flex">
          {shortKeys.map((k) => (
            <kbd
              key={k}
              className="rounded border border-border bg-card px-1 py-0.5 leading-none"
            >
              {k}
            </kbd>
          ))}
        </span>
      )}

      {collapsed && (
        <div className="acrylic-surface pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-popover-foreground opacity-0 transition-opacity group-hover:opacity-100">
          {item.label}
        </div>
      )}
    </Link>
  );
}

export function MobileMenuTrigger() {
  const { isMobile, setMobileOpen } = useSidebar();

  if (!isMobile) return null;

  return (
    <button
      onClick={() => setMobileOpen(true)}
      className="touch-icon flex h-8 w-8 items-center justify-center rounded-md text-foreground transition-colors hover:bg-[var(--sidebar-item-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
      aria-label="Open navigation menu"
    >
      <Menu className="h-4 w-4" />
    </button>
  );
}
