'use client';

import Topbar from '@/components/layout/topbar';
import { Bell } from 'lucide-react';

export default function NotificationsPage() {
  return (
    <>
      <Topbar title="Notifications" subtitle="Stay updated with your campus activities" />

      <div className="p-6 space-y-6">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
            <Bell className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-[18px] font-bold text-foreground mb-2">No new notifications</h3>
          <p className="text-[14px] text-muted-foreground max-w-xs">
            You're all caught up! We'll notify you when there are updates to your reported issues.
          </p>
        </div>
      </div>
    </>
  );
}
