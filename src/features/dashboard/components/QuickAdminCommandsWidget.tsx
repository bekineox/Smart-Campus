import { Sparkles } from 'lucide-react';
import Link from 'next/link';
import { Card , CardContent} from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function QuickAdminCommandsWidget() {
  return (
    <Card>
      <CardContent className="p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">Quick Admin Commands</p>
        <Sparkles className="h-4 w-4 text-primary" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/admin/assignments"
          className={cn(
            buttonVariants({ variant: 'outline' }),
            "text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
          )}
        >
          🚀 <span className="truncate">Assign Issues</span>
        </Link>
        <Link
          href="/admin/announcements"
          className={cn(
            buttonVariants({ variant: 'outline' }),
            "text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
          )}
        >
          📢 <span className="truncate">Broadcast Alert</span>
        </Link>
        <Link
          href="/admin/departments"
          className={cn(
            buttonVariants({ variant: 'outline' }),
            "text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
          )}
        >
          👥 <span className="truncate">Manage Teams</span>
        </Link>
        <Link
          href="/admin/settings"
          className={cn(
            buttonVariants({ variant: 'outline' }),
            "text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
          )}
        >
          ⚙️ <span className="truncate">System Config</span>
        </Link>
      </div>
    </CardContent>
    </Card>
  );
}
