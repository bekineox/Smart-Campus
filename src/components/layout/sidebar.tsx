'use client';

/**
 * Sidebar — Production-grade SaaS navigation component.
 *
 * Architecture:
 *  - Config-driven: Navigation defined in `navigation.config.ts`, rendered generically
 *  - Session context: User/role data from `useSession()`, no independent fetches
 *  - Sidebar context: Collapsed/mobile state from `useSidebar()`, synced with layouts
 *  - Permission-ready: Items can be filtered by permission (future RBAC)
 *  - Collapsible: Desktop icon-only mode with tooltips, persisted to localStorage
 *  - Responsive: Mobile overlay drawer with backdrop
 *
 * Visual style: Vercel's restraint + Linear's hierarchy + Stripe's clarity.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronLeft,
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

// ─── Sidebar Component ───────────────────────────────────────────────────────

export default function Sidebar() {
  const pathname = usePathname();
  const { user, role, isManager } = useSession();
  const { collapsed, toggleCollapsed, isMobile, mobileOpen, setMobileOpen } = useSidebar();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Get the navigation config for the current role
  const config = getNavigationForRole(role, { isManager });

  // Close user menu on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
  };

  const LogoIcon = config.logoIcon;

  // ─── Sidebar Content (shared between desktop & mobile) ───────────────────

  const sidebarContent = (
    <>
      {/* Logo Header */}
      <div
        className={cn(
          'flex items-center h-14 border-b border-border/50 shrink-0',
          collapsed && !isMobile ? 'justify-center' : 'px-4 gap-3',
        )}
      >
        <div
          className={cn(
            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
            role === 'ADMIN'
              ? 'bg-foreground text-background'
              : role === 'STAFF'
                ? 'bg-foreground text-background'
                : 'bg-foreground text-background',
          )}
        >
          <LogoIcon className="w-4 h-4" />
        </div>
        {(!collapsed || isMobile) && (
          <span className="font-semibold text-[14px] text-foreground tracking-tight whitespace-nowrap">
            {config.logoText}
          </span>
        )}
        {/* Collapse toggle — desktop only, inside header */}
        {!isMobile && (!collapsed ? (
          <button
            onClick={toggleCollapsed}
            className="ml-auto w-6 h-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        ) : null)}
        {/* Close button — mobile only */}
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto w-6 h-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto py-3" role="navigation" aria-label="Main navigation">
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
      <div className="border-t border-border/50 shrink-0">
        {/* Settings Link */}
        <div className={cn('pt-2', collapsed && !isMobile ? 'px-2' : 'px-3')}>
          <NavLink
            item={{
              label: role === 'ADMIN' ? 'Settings' : 'Profile & Settings',
              href: config.settingsHref,
              icon: SettingsIcon,
            }}
            pathname={pathname}
            collapsed={collapsed && !isMobile}
          />
        </div>

        {/* User Menu */}
        <div
          className={cn('px-3 pb-3 pt-2', collapsed && !isMobile && 'px-2')}
          ref={userMenuRef}
        >
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className={cn(
                'flex items-center gap-3 w-full rounded-md py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                'text-foreground hover:bg-secondary/60',
                collapsed && !isMobile ? 'justify-center px-0' : 'px-3',
              )}
              title={collapsed && !isMobile ? user?.name ?? 'User' : undefined}
              aria-label="User menu"
              aria-expanded={userMenuOpen}
            >
              <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-[12px] font-semibold text-foreground shrink-0">
                {user?.name?.charAt(0).toUpperCase() ?? 'U'}
              </div>
              {(!collapsed || isMobile) && (
                <>
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-[13px] font-medium text-foreground truncate leading-tight">
                      {user?.name ?? 'Loading...'}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate leading-tight">
                      {role === 'ADMIN' ? 'Administrator' : role === 'STAFF' ? 'Staff' : 'Student'}
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform duration-200',
                      userMenuOpen && 'rotate-180',
                    )}
                  />
                </>
              )}

              {/* Tooltip for collapsed */}
              {collapsed && !isMobile && (
                <div className="absolute left-full ml-2 px-2.5 py-1.5 bg-popover text-popover-foreground text-xs font-medium rounded-md shadow-md border border-border/60 opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity">
                  {user?.name ?? 'User'}
                </div>
              )}
            </button>

            {/* User Menu Dropdown */}
            {userMenuOpen && (
              <div className={cn(
                'absolute z-50 w-52 rounded-md shadow-lg bg-popover border border-border/60 py-1',
                collapsed && !isMobile
                  ? 'left-full bottom-0 ml-2'
                  : 'bottom-full left-0 mb-1',
              )}>
                <div className="px-3 py-2 border-b border-border/40">
                  <p className="text-[13px] font-medium text-foreground truncate">{user?.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
                </div>
                <div className="py-1">
                  <Link
                    href={config.profileHref}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-1.5 text-[13px] text-foreground hover:bg-secondary/60 transition-colors"
                  >
                    <User className="w-4 h-4 text-muted-foreground" /> Profile
                  </Link>
                  <Link
                    href={config.settingsHref}
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-1.5 text-[13px] text-foreground hover:bg-secondary/60 transition-colors"
                  >
                    <SettingsIcon className="w-4 h-4 text-muted-foreground" /> Settings
                  </Link>
                </div>
                <div className="py-1 border-t border-border/40">
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-[13px] text-rose-600 hover:bg-rose-500/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Expand button — collapsed desktop only */}
        {collapsed && !isMobile && (
          <div className="px-2 pb-2">
            <button
              onClick={toggleCollapsed}
              className="flex items-center justify-center w-full py-1.5 rounded-md text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronLeft className="w-4 h-4 rotate-180" />
            </button>
          </div>
        )}
      </div>
    </>
  );

  // ─── Desktop Sidebar ─────────────────────────────────────────────────────

  if (!isMobile) {
    return (
      <aside
        className={cn(
          'fixed left-0 top-0 h-screen flex flex-col z-40 border-r border-border/60 bg-card transition-[width] duration-200 ease-out',
        )}
        style={{ width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH }}
        role="complementary"
        aria-label="Sidebar"
      >
        {sidebarContent}
      </aside>
    );
  }

  // ─── Mobile Drawer ───────────────────────────────────────────────────────

  return (
    <>
      {/* Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <aside
        className={cn(
          'fixed left-0 top-0 h-screen flex flex-col z-50 bg-card border-r border-border/60 transition-transform duration-200 ease-out',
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

// ─── NavGroupSection ─────────────────────────────────────────────────────────

function NavGroupSection({
  group,
  pathname,
  collapsed,
}: {
  group: NavGroup;
  pathname: string;
  collapsed: boolean;
}) {
  return (
    <div className={cn('mb-5', collapsed ? 'px-2' : 'px-3')}>
      {/* Section header — muted, lightweight, Vercel-style */}
      {!collapsed && (
        <p
          className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground mb-1.5 px-3"
          role="presentation"
        >
          {group.label}
        </p>
      )}
      {/* Thin separator for collapsed mode instead of text headers */}
      {collapsed && (
        <div className="h-px bg-border/40 mx-1 mb-2" role="presentation" />
      )}
      <div className="space-y-0.5">
        {group.items.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            pathname={pathname}
            collapsed={collapsed}
          />
        ))}
      </div>
    </div>
  );
}

// ─── NavLink ─────────────────────────────────────────────────────────────────

function NavLink({
  item,
  pathname,
  collapsed,
}: {
  item: NavItem;
  pathname: string;
  collapsed: boolean;
}) {
  const active = isRouteActive(pathname, item.href, item.exact);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      className={cn(
        'flex items-center gap-3 py-[7px] rounded-md transition-colors relative group',
        collapsed ? 'justify-center px-0' : 'px-3',
        active
          ? 'bg-secondary/70 text-foreground font-medium'
          : 'text-muted-foreground hover:bg-secondary/40 hover:text-foreground',
      )}
      aria-current={active ? 'page' : undefined}
    >
      <Icon
        className={cn(
          'w-[18px] h-[18px] shrink-0 transition-colors',
          active ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground',
        )}
      />

      {!collapsed && (
        <span className="text-[13px] leading-none">{item.label}</span>
      )}

      {/* Tooltip for collapsed state */}
      {collapsed && (
        <div className="absolute left-full ml-2 px-2.5 py-1.5 bg-popover text-popover-foreground text-xs font-medium rounded-md shadow-md border border-border/60 opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity">
          {item.label}
        </div>
      )}
    </Link>
  );
}

// ─── Mobile Trigger (exported for use in topbar) ─────────────────────────────

export function MobileMenuTrigger() {
  const { isMobile, setMobileOpen } = useSidebar();

  if (!isMobile) return null;

  return (
    <button
      onClick={() => setMobileOpen(true)}
      className="w-9 h-9 rounded-md flex items-center justify-center hover:bg-secondary transition-colors md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label="Open navigation menu"
    >
      <Menu className="w-5 h-5 text-foreground" />
    </button>
  );
}
