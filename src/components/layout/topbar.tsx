'use client';

import { fetchWithAuth } from '@/lib/api';
import { Bell, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface TopbarProps {
  title: string;
  subtitle?: string;
  searchQuery?: string;
  onSearchQueryChange?: (val: string) => void;
}

export default function Topbar({ title, subtitle, searchQuery, onSearchQueryChange }: TopbarProps) {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(localStorage.getItem('token'));
  }, []);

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

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card px-6 shadow-card">
      <div>
        <h1 className="text-[20px] font-bold text-foreground leading-tight">{title}</h1>
        {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-4">
        {onSearchQueryChange && (
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search issues..."
              className="pl-9 w-64 h-10 text-[13px] bg-secondary border-border rounded-md"
              value={searchQuery || ''}
              onChange={(e) => onSearchQueryChange(e.target.value)}
            />
          </div>
        )}
        
        {/* Interactive Notification Bell */}
        <Link 
          href={`${roleBasePath}/notifications`}
          className="relative w-10 h-10 rounded-md flex items-center justify-center hover:bg-secondary transition-colors"
          title="Notifications"
        >
          <Bell className="w-[18px] h-[18px] text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] flex items-center justify-center bg-destructive text-[10px] font-bold text-white rounded-full px-1 ring-2 ring-card shadow-sm">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>
        
        {/* Interactive Profile Avatar */}
        <Link 
          href={`${roleBasePath}/profile`}
          className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[13px] font-bold text-primary-foreground hover:opacity-90 hover:shadow-sm transition-all"
          title="My Profile"
        >
          {avatarInitial}
        </Link>
      </div>
    </header>
  );
}
