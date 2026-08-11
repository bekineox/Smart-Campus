'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  PlusCircle,
  FileText,
  List,
  Shield,
  Settings,
  GraduationCap,
  LogOut,
  ChevronLeft,
  Users,
  Building2,
  Megaphone,
  BarChart3,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { logout, fetchWithAuth } from '@/lib/api';
import { cn } from '@/lib/utils';

// --- Navigation Architecture (Phase 1) ---

type NavItem = {
  label: string;
  href: string;
  icon: any;
  roles?: string[];
  exact?: boolean;
};

type NavGroup = {
  title: string;
  items: NavItem[];
  roles?: string[];
};

const navigationConfig: NavGroup[] = [
  // Student & Staff Navigation
  {
    title: 'Menu',
    roles: ['STUDENT', 'STAFF'],
    items: [
      { label: 'Dashboard', href: '/student/dashboard', icon: LayoutDashboard },
      { label: 'Report Issue', href: '/student/issues/new', icon: PlusCircle },
      { label: 'My Reports', href: '/student/issues/my-reports', icon: FileText },
      { label: 'All Issues', href: '/student/issues', icon: List },
    ],
  },
  
  // Administrator Navigation
  {
    title: 'Overview',
    roles: ['ADMIN'],
    items: [
      { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: 'Operations',
    roles: ['ADMIN'],
    items: [
      { label: 'Issues', href: '/admin/issues', icon: List },
      { label: 'Departments', href: '/admin/departments', icon: Building2 },
    ],
  },
  {
    title: 'People',
    roles: ['ADMIN'],
    items: [
      { label: 'Users', href: '/admin/users', icon: Users },
    ],
  },
  {
    title: 'Communication',
    roles: ['ADMIN'],
    items: [
      { label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
    ],
  },
  {
    title: 'Insights',
    roles: ['ADMIN'],
    items: [
      { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(localStorage.getItem('token'));
    
    // Load persisted collapsed state
    const savedState = localStorage.getItem('sidebar-collapsed');
    if (savedState !== null) {
      setCollapsed(JSON.parse(savedState));
    }
  }, []);

  const toggleCollapse = () => {
    const newState = !collapsed;
    setCollapsed(newState);
    localStorage.setItem('sidebar-collapsed', JSON.stringify(newState));
  };

  // Phase 3: Use existing session/auth context (fetching profile)
  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
    enabled: !!token,
  });

  const userRole = profile?.role || 'STUDENT'; // Fallback

  const handleLogout = async () => {
    await logout();
  };

  // Phase 2: Route matching logic
  const isRouteActive = (href: string, exact?: boolean) => {
    if (exact) {
      return pathname === href;
    }
    // Prefix matching for nested routes (e.g. /admin/issues/123 highlights /admin/issues)
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Filter navigation groups based on role
  const visibleGroups = navigationConfig.filter(group => {
    if (!group.roles) return true;
    return group.roles.includes(userRole);
  }).map(group => ({
    ...group,
    items: group.items.filter(item => !item.roles || item.roles.includes(userRole))
  }));

  const settingsHref = userRole === 'ADMIN' ? '/admin/settings' : '/student/profile';

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-screen flex flex-col z-40 border-r transition-all duration-300 bg-card border-border",
        collapsed ? "w-[68px]" : "w-[240px]"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-border/60 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0 shadow-sm">
          <GraduationCap className="w-5 h-5 text-primary-foreground" />
        </div>
        {!collapsed && (
          <span className="font-bold text-[15px] text-foreground tracking-tight whitespace-nowrap animate-in fade-in duration-300">
            Smart Campus
          </span>
        )}
      </div>

      {/* Navigation (Phase 2 & Phase 4 Polish) */}
      <nav className="flex-1 overflow-y-auto py-4 custom-scrollbar">
        {visibleGroups.map((group, groupIndex) => (
          <div key={group.title} className={cn("mb-6", collapsed ? "px-2" : "px-3")}>
            {!collapsed && (
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70 mb-2 px-3">
                {group.title}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = isRouteActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 py-2 rounded-md transition-colors relative group",
                      collapsed ? "justify-center px-0" : "px-3",
                      isActive 
                        ? "bg-primary/10 text-primary font-semibold" 
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground font-medium"
                    )}
                  >
                    <item.icon className={cn(
                      "w-[18px] h-[18px] shrink-0 transition-colors",
                      isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                    )} />
                    
                    {!collapsed && (
                      <span className="text-[13px]">{item.label}</span>
                    )}

                    {/* Tooltip for collapsed state (Phase 4) */}
                    {collapsed && (
                      <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground text-xs font-semibold rounded-md shadow-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                        {item.label}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Navigation (Settings & Logout) */}
      <div className="p-3 border-t border-border/60 shrink-0 space-y-1">
        <Link
          href={settingsHref}
          title={collapsed ? "Settings" : undefined}
          className={cn(
            "flex items-center gap-3 py-2 rounded-md transition-colors relative group",
            collapsed ? "justify-center px-0" : "px-3",
            isRouteActive(settingsHref)
              ? "bg-primary/10 text-primary font-semibold"
              : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground font-medium"
          )}
        >
          <Settings className={cn(
            "w-[18px] h-[18px] shrink-0 transition-colors",
            isRouteActive(settingsHref) ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
          )} />
          {!collapsed && <span className="text-[13px]">Settings</span>}
          {collapsed && (
            <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground text-xs font-semibold rounded-md shadow-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
              Settings
            </div>
          )}
        </Link>
        
        <button
          onClick={handleLogout}
          title={collapsed ? "Sign Out" : undefined}
          className={cn(
            "flex items-center gap-3 py-2 rounded-md transition-colors relative group w-full text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 font-medium",
            collapsed ? "justify-center px-0" : "px-3"
          )}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span className="text-[13px]">Sign Out</span>}
          {collapsed && (
            <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground text-xs font-semibold rounded-md shadow-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
              Sign Out
            </div>
          )}
        </button>
        
        <button
          onClick={toggleCollapse}
          className={cn(
            "flex items-center gap-3 py-2 rounded-md transition-colors relative group w-full text-muted-foreground hover:bg-secondary/60 hover:text-foreground font-medium mt-1",
            collapsed ? "justify-center px-0" : "px-3"
          )}
        >
          <ChevronLeft className={cn("w-[18px] h-[18px] shrink-0 transition-transform duration-300", collapsed ? "rotate-180" : "")} />
          {!collapsed && <span className="text-[13px]">Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
