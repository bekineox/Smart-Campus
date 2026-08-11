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
  Wrench,
  CheckCircle2,
  ClipboardList,
  Bell,
  User,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { logout, fetchWithAuth } from '@/lib/api';
import { cn } from '@/lib/utils';

type NavItem = {
  label: string;
  href: string;
  icon: any;
  exact?: boolean;
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(localStorage.getItem('token'));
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

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json();
    },
    enabled: !!token,
    refetchInterval: 30000,
  });

  const userRole = profile?.role || 'STUDENT';
  const isManager = profile?.isManager ?? false;
  const unreadCount = notifications?.filter((n: any) => !n.read).length ?? 0;

  const handleLogout = async () => {
    await logout();
  };

  const isRouteActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Construct dynamic navigation based on role
  let visibleGroups: NavGroup[] = [];
  let logoIcon = GraduationCap;
  let logoText = 'Smart Campus';
  let settingsHref = '/student/profile';

  if (userRole === 'ADMIN') {
    logoIcon = Shield;
    logoText = 'Admin Portal';
    settingsHref = '/admin/settings';
    visibleGroups = [
      {
        title: 'Overview',
        items: [{ label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard, exact: true }],
      },
      {
        title: 'Operations',
        items: [
          { label: 'All Issues', href: '/admin/issues', icon: List },
          { label: 'Assign Issues', href: '/admin/assignments', icon: Shield },
          { label: 'Departments', href: '/admin/departments', icon: Building2 },
        ],
      },
      {
        title: 'People',
        items: [{ label: 'Users', href: '/admin/users', icon: Users }],
      },
      {
        title: 'Communication',
        items: [
          { label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
          { label: 'Notifications', href: '/admin/notifications', icon: Bell },
        ],
      },
      {
        title: 'Insights',
        items: [{ label: 'Analytics', href: '/admin/analytics', icon: BarChart3 }],
      },
    ];
  } else if (userRole === 'STAFF') {
    logoIcon = Wrench;
    logoText = 'Staff Portal';
    settingsHref = '/department/profile';
    visibleGroups = [
      {
        title: 'Department',
        items: [
          { label: 'Dashboard', href: '/department/dashboard', icon: LayoutDashboard },
          ...(isManager
            ? [
                { label: 'Assigned Issues', href: '/department/assigned-issues', icon: CheckCircle2 },
                { label: 'All Issues', href: '/department/issues', icon: ClipboardList },
              ]
            : [{ label: 'My Tasks', href: '/department/assigned-issues', icon: CheckCircle2 }]),
          { label: 'Analytics', href: '/department/analytics', icon: BarChart3 },
          { label: 'Notifications', href: '/department/notifications', icon: Bell },
        ],
      },
    ];
  } else {
    // STUDENT
    logoIcon = GraduationCap;
    logoText = 'Student Portal';
    settingsHref = '/student/profile';
    visibleGroups = [
      {
        title: 'Menu',
        items: [
          { label: 'Dashboard', href: '/student/dashboard', icon: LayoutDashboard },
          { label: 'Report Issue', href: '/student/report-issue', icon: PlusCircle },
          { label: 'My Reports', href: '/student/my-reports', icon: FileText },
          { label: 'All Issues', href: '/student/issues', icon: List },
          { label: 'Notifications', href: '/student/notifications', icon: Bell },
        ],
      },
    ];
  }

  const LogoIcon = logoIcon;

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-screen flex flex-col z-40 border-r transition-all duration-300 bg-card border-border",
        collapsed ? "w-[68px]" : "w-[240px]"
      )}
    >
      {/* Logo */}
      <div className={cn("flex items-center h-16 border-b border-border/60 shrink-0", collapsed ? "justify-center" : "px-4 gap-3")}>
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm", 
            userRole === 'ADMIN' ? 'bg-red-600' : 
            userRole === 'STAFF' ? 'bg-orange-500' : 'bg-primary'
          )}>
          <LogoIcon className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <span className="font-bold text-[15px] text-foreground tracking-tight whitespace-nowrap animate-in fade-in duration-300">
            {logoText}
          </span>
        )}
      </div>

      {/* Navigation */}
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
                    <div className="relative flex items-center justify-center">
                      <item.icon className={cn(
                        "w-[18px] h-[18px] shrink-0 transition-colors",
                        isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                      )} />
                      {item.label === 'Notifications' && unreadCount > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] flex items-center justify-center bg-destructive text-[9px] font-bold text-white rounded-full px-1 ring-2 ring-[var(--sidebar-bg)] group-hover:ring-[var(--sidebar-item-hover)]">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </div>
                    
                    {!collapsed && (
                      <span className="text-[13px]">{item.label}</span>
                    )}

                    {!collapsed && item.label === 'Notifications' && unreadCount > 0 && (
                      <span className="ml-auto min-w-[18px] h-[18px] flex items-center justify-center bg-destructive text-[10px] font-bold text-white rounded-full px-1.5 leading-none">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}

                    {/* Tooltip for collapsed state */}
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

      {/* Footer Navigation */}
      <div className="p-3 border-t border-border/60 shrink-0 space-y-1">
        <Link
          href={settingsHref}
          title={collapsed ? "Settings/Profile" : undefined}
          className={cn(
            "flex items-center gap-3 py-2 rounded-md transition-colors relative group",
            collapsed ? "justify-center px-0" : "px-3",
            isRouteActive(settingsHref)
              ? "bg-primary/10 text-primary font-semibold"
              : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground font-medium"
          )}
        >
          {userRole === 'ADMIN' ? (
            <Settings className={cn("w-[18px] h-[18px] shrink-0 transition-colors", isRouteActive(settingsHref) ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
          ) : (
            <User className={cn("w-[18px] h-[18px] shrink-0 transition-colors", isRouteActive(settingsHref) ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
          )}
          {!collapsed && <span className="text-[13px]">{userRole === 'ADMIN' ? 'Settings' : 'Profile'}</span>}
          {collapsed && (
            <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground text-xs font-semibold rounded-md shadow-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
              {userRole === 'ADMIN' ? 'Settings' : 'Profile'}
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
