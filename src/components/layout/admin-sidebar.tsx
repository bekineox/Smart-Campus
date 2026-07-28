'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  List,
  Shield,
  Users,
  Building,
  BarChart3,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Megaphone,
  Settings,
  Bell,
  User,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { logout } from '@/lib/api';

const navItems = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'All Issues', href: '/admin/issues', icon: List },
  { label: 'Assign Issues', href: '/admin/assignments', icon: Shield },
  { label: 'Departments', href: '/admin/departments', icon: Building },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
  { label: 'Notifications', href: '/admin/notifications', icon: Bell },
  { label: 'Profile', href: '/admin/profile', icon: User },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(localStorage.getItem('token'));
  }, []);

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json();
    },
    enabled: !!token,
    refetchInterval: 30000,
  });

  const unreadCount = notifications?.filter((n: any) => !n.read).length ?? 0;

  const handleLogout = async () => {
    await logout();
  };

  return (
    <aside
      className={`fixed left-0 top-0 h-screen flex flex-col z-40 border-r transition-all duration-300 ${
        collapsed ? 'w-[68px]' : 'w-[240px]'
      }`}
      style={{
        backgroundColor: 'var(--sidebar-bg)',
        borderColor: 'var(--sidebar-border)',
      }}
    >
      <div className={`flex items-center h-16 border-b ${collapsed ? 'justify-center' : 'justify-between px-4'}`} style={{ borderColor: 'var(--sidebar-border)' }}>
        {!collapsed && (
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-[15px] text-foreground whitespace-nowrap">Admin Portal</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`flex flex-shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-[var(--sidebar-item-hover)] ${collapsed ? 'w-10 h-10' : 'w-8 h-8'}`}
          style={{ color: 'var(--sidebar-text)' }}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-[18px] h-[18px]" />
          ) : (
            <PanelLeftClose className="w-[18px] h-[18px]" />
          )}
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className={`text-[11px] font-semibold uppercase tracking-wider mb-3 px-3 ${collapsed ? 'hidden' : ''}`} style={{ color: 'var(--sidebar-text)' }}>
          Admin
        </p>
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/admin/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors group ${
                isActive ? 'text-primary' : 'hover:bg-[var(--sidebar-item-hover)]'
              }`}
              style={{
                color: isActive ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)',
                backgroundColor: isActive ? 'var(--sidebar-item-active)' : 'transparent',
              }}
              title={collapsed ? item.label : undefined}
            >
              <div className="relative flex items-center justify-center">
                <item.icon className={`w-[18px] h-[18px] flex-shrink-0 ${isActive ? 'text-primary' : 'text-[var(--sidebar-text)] group-hover:text-foreground'}`} />
                {item.label === 'Notifications' && unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] flex items-center justify-center bg-destructive text-[9px] font-bold text-white rounded-full px-1 ring-2 ring-[var(--sidebar-bg)] group-hover:ring-[var(--sidebar-item-hover)]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && item.label === 'Notifications' && unreadCount > 0 && (
                <span className="ml-auto min-w-[18px] h-[18px] flex items-center justify-center bg-destructive text-[10px] font-bold text-white rounded-full px-1.5 leading-none">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t" style={{ borderColor: 'var(--sidebar-border)' }}>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] font-medium w-full transition-colors hover:bg-[var(--sidebar-item-hover)]"
          style={{ color: 'var(--sidebar-text)' }}
          title={collapsed ? 'Sign Out' : undefined}
        >
          <LogOut className="w-[18px] h-[18px] flex-shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
