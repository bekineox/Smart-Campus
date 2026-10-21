"use client";

import { Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card , CardContent} from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function QuickCommandsWidget() {
  const router = useRouter();

  return (
    <Card>
      <CardContent className="p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">Quick Admin Commands</p>
        <Sparkles className="h-4 w-4 text-primary" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          onClick={() => router.push('/admin/assignments')}
          variant="outline"
          className="text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
        >
          🚀 <span className="truncate">Assign Issues</span>
        </Button>
        <Button
          onClick={() => router.push('/admin/announcements')}
          variant="outline"
          className="text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
        >
          📢 <span className="truncate">Broadcast Alert</span>
        </Button>
        <Button
          onClick={() => router.push('/admin/departments')}
          variant="outline"
          className="text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
        >
          👥 <span className="truncate">Manage Teams</span>
        </Button>
        <Button
          onClick={() => router.push('/admin/settings')}
          variant="outline"
          className="text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
        >
          ⚙️ <span className="truncate">System Config</span>
        </Button>
      </div>
    </CardContent>
    </Card>
  );
}
