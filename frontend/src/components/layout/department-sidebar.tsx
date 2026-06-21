'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ClipboardList,
  CheckCircle2,
  Wrench,
  LogOut,
  ChevronLeft,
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
        collapsed ? 'w-[68px]' : 'w-[240px]'
      }`}
      style={{
        backgroundColor: 'var(--sidebar-bg)',
        borderColor: 'var(--sidebar-border)',
      }}
    >
      <div className="flex items-center gap-3 px-4 h-16 border-b" style={{ borderColor: 'var(--sidebar-border)' }}>
        <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center flex-shrink-0">
          <Wrench className="w-5 h-5 text-white" />
        </div>
        {!collapsed && <span className="font-bold text-[15px] text-foreground whitespace-nowrap">Staff Portal</span>}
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
                isActive ? 'text-primary' : 'hover:bg-[var(--sidebar-item-hover)]'
              }`}
              style={{
                color: isActive ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)',
                backgroundColor: isActive ? 'var(--sidebar-item-active)' : 'transparent',
              }}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className={`w-[18px] h-[18px] flex-shrink-0 ${isActive ? 'text-primary' : 'text-[var(--sidebar-text)] group-hover:text-foreground'}`} />
              {!collapsed && <span>{item.label}</span>}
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
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-[14px] font-medium w-full transition-colors hover:bg-[var(--sidebar-item-hover)] mt-1"
          style={{ color: 'var(--sidebar-text)' }}
        >
          <ChevronLeft className={`w-[18px] h-[18px] flex-shrink-0 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          {!collapsed && <span className="text-[13px]">Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
