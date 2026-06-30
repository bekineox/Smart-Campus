'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ClipboardList,
  CheckCircle2,
  Wrench,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  BarChart3,
  User,
  Bell,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

export default function DepartmentSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(localStorage.getItem('token'));
  }, []);

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', token],
    queryFn: async () => {
      const response = await fetch('http://localhost:3001/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
    enabled: !!token,
  });

  const isManager = userProfile?.isManager ?? false;

  const dynamicNavItems = [
    { label: 'Dashboard', href: '/department/dashboard', icon: LayoutDashboard },
    ...(isManager
      ? [
          { label: 'Assigned Issues', href: '/department/assigned-issues', icon: CheckCircle2 },
          { label: 'All Issues', href: '/department/issues', icon: ClipboardList },
        ]
      : [
          { label: 'My Tasks', href: '/department/assigned-issues', icon: CheckCircle2 },
        ]),
    { label: 'Analytics', href: '/department/analytics', icon: BarChart3 },
    { label: 'Notifications', href: '/department/notifications', icon: Bell },
    { label: 'Profile', href: '/department/profile', icon: User },
  ];

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  return (
    <aside
      className={`fixed left-0 top-0 h-screen flex flex-col z-40 border-r transition-all duration-300 ${
        collapsed ? 'w-17' : 'w-60'
      }`}
      style={{
        backgroundColor: 'var(--sidebar-bg)',
        borderColor: 'var(--sidebar-border)',
      }}
    >
      <div className={`flex items-center h-16 border-b ${collapsed ? 'justify-center' : 'justify-between px-4'}`} style={{ borderColor: 'var(--sidebar-border)' }}>
        {!collapsed && (
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-[15px] text-foreground whitespace-nowrap">Staff Portal</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`flex shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-(--sidebar-item-hover) ${collapsed ? 'w-10 h-10' : 'w-8 h-8'}`}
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
          Department
        </p>
        {dynamicNavItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors group ${
                isActive ? 'text-primary' : 'hover:bg-[--sidebar-item-hover]'
              }`}
              style={{
                color: isActive ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)',
                backgroundColor: isActive ? 'var(--sidebar-item-active)' : 'transparent',
              }}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-primary' : 'text-(--sidebar-text) group-hover:text-foreground'}`} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t" style={{ borderColor: 'var(--sidebar-border)' }}>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] font-medium w-full transition-colors hover:bg-(--sidebar-item-hover)"
          style={{ color: 'var(--sidebar-text)' }}
          title={collapsed ? 'Sign Out' : undefined}
        >
          <LogOut className="w-4.5 h-4.5 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
