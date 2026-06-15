'use client';

import { Bell, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface TopbarProps {
  title: string;
  subtitle?: string;
}

export default function Topbar({ title, subtitle }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border bg-card/80 backdrop-blur-sm flex items-center justify-between px-6">
      <div>
        <h1 className="text-[20px] font-bold text-foreground leading-tight">{title}</h1>
        {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search issues..."
            className="pl-9 w-64 h-9 text-[13px] bg-secondary border-border rounded-lg"
          />
        </div>
        <button className="relative w-9 h-9 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors">
          <Bell className="w-[18px] h-[18px] text-muted-foreground" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full"></span>
        </button>
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[13px] font-bold text-white cursor-pointer">
          U
        </div>
      </div>
    </header>
  );
}
