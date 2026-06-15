'use client';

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
      const res = await fetch('http://localhost:3001/api/auth/profile', {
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
      const res = await fetch('http://localhost:3001/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json();
    },
    enabled: !!token,
    // Poll every 30 seconds for live notifications updates
    refetchInterval: 30000,
  });

  const hasUnread = notifications?.some((n: any) => !n.read) ?? false;
  const avatarInitial = profile?.name ? profile.name.charAt(0).toUpperCase() : 'U';

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border bg-card/80 backdrop-blur-sm flex items-center justify-between px-6">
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
              className="pl-9 w-64 h-9 text-[13px] bg-secondary border-border rounded-lg"
              value={searchQuery || ''}
              onChange={(e) => onSearchQueryChange(e.target.value)}
            />
          </div>
        )}
        
        {/* Interactive Notification Bell */}
        <Link 
          href="/student/notifications" 
          className="relative w-9 h-9 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors"
          title="Notifications"
        >
          <Bell className="w-[18px] h-[18px] text-muted-foreground" />
          {hasUnread && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full ring-2 ring-card"></span>
          )}
        </Link>
        
        {/* Interactive Profile Avatar */}
        <Link 
          href="/student/profile" 
          className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[13px] font-bold text-white hover:opacity-90 hover:shadow-sm transition-all"
          title="My Profile"
        >
          {avatarInitial}
        </Link>
      </div>
    </header>
  );
}
