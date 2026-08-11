'use client';

import { fetchWithAuth, logout } from '@/lib/api';
import { Bell, Search, User, Settings, LogOut } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';

interface TopbarProps {
  title: string;
  subtitle?: string;
  searchQuery?: string;
  onSearchQueryChange?: (val: string) => void;
}

export default function Topbar({ title, subtitle, searchQuery, onSearchQueryChange }: TopbarProps) {
  const [token, setToken] = useState<string | null>(null);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setToken(localStorage.getItem('token'));
  }, []);

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuRef]);

  // Query to fetch user profile for avatar initials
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

  // Query to fetch user notifications for the unread status indicator (bell red dot)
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
    // Poll every 30 seconds for live notifications updates
    refetchInterval: 30000,
  });

  const unreadCount = notifications?.filter((n: any) => !n.read).length ?? 0;
  const avatarInitial = profile?.name ? profile.name.charAt(0).toUpperCase() : 'U';

  const roleBasePath = profile?.role === 'STAFF' ? '/department' : profile?.role === 'ADMIN' ? '/admin' : '/student';
  const settingsPath = profile?.role === 'ADMIN' ? '/admin/settings' : `${roleBasePath}/profile`;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card px-6">
      <div>
        <h1 className="text-[18px] font-bold text-foreground tracking-tight">{title}</h1>
        {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-4">
        {onSearchQueryChange && (
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search issues..."
              className="pl-9 w-64 h-9 text-[13px] bg-secondary border-transparent focus:border-border rounded-md"
              value={searchQuery || ''}
              onChange={(e) => onSearchQueryChange(e.target.value)}
            />
          </div>
        )}
        
        {/* Interactive Notification Bell */}
        <Link 
          href={`${roleBasePath}/notifications`}
          className="relative w-9 h-9 rounded-md flex items-center justify-center hover:bg-secondary transition-colors"
          title="Notifications"
        >
          <Bell className="w-[18px] h-[18px] text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] flex items-center justify-center bg-destructive text-[10px] font-bold text-white rounded-full px-1 ring-2 ring-card shadow-sm">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>
        
        {/* Interactive Profile Avatar with Dropdown */}
        <div className="relative" ref={menuRef}>
          <button 
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[13px] font-bold text-primary-foreground hover:opacity-90 hover:shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
            title="User Menu"
          >
            {avatarInitial}
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-popover border border-border/60 py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="px-4 py-3 border-b border-border/60">
                <p className="text-[14px] font-semibold text-foreground truncate">{profile?.name || 'Loading...'}</p>
                <p className="text-[12px] text-muted-foreground truncate">{profile?.email || 'Loading...'}</p>
              </div>
              <div className="py-1">
                <Link 
                  href={`${roleBasePath}/profile`}
                  onClick={() => setIsUserMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-[13px] text-foreground hover:bg-secondary/60 transition-colors"
                >
                  <User className="w-4 h-4 text-muted-foreground" /> Profile
                </Link>
                <Link 
                  href={settingsPath}
                  onClick={() => setIsUserMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-[13px] text-foreground hover:bg-secondary/60 transition-colors"
                >
                  <Settings className="w-4 h-4 text-muted-foreground" /> Settings
                </Link>
              </div>
              <div className="py-1 border-t border-border/60">
                <button
                  onClick={async () => {
                    setIsUserMenuOpen(false);
                    await logout();
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2 text-[13px] text-rose-600 hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
