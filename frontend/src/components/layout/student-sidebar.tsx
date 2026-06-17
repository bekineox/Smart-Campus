'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  PlusCircle,
  FileText,
  List,
  Bell,
  GraduationCap,
  LogOut,
  ChevronLeft,
  User,
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { label: 'Dashboard', href: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Report Issue', href: '/student/report-issue', icon: PlusCircle },
  { label: 'My Reports', href: '/student/my-reports', icon: FileText },
  { label: 'All Issues', href: '/student/issues', icon: List },
  { label: 'Notifications', href: '/student/notifications', icon: Bell },
  { label: 'Profile', href: '/student/profile', icon: User },
];

export default function StudentSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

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
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <GraduationCap className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <span className="block truncate text-[15px] font-bold text-foreground">Smart Campus</span>
            <span className="block text-[11px] font-medium text-muted-foreground">Student Portal</span>
          </div>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className={`text-[11px] font-semibold uppercase tracking-wider mb-3 px-3 ${collapsed ? 'hidden' : ''}`} style={{ color: 'var(--sidebar-text)' }}>
          Menu
        </p>
        {navItems.map((item) => {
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
