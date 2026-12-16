import { Building2, Megaphone, SlidersHorizontal, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const COMMANDS = [
  {
    href: '/admin/assignments',
    label: 'Assign Issues',
    icon: UserPlus,
  },
  {
    href: '/admin/announcements',
    label: 'Broadcast Alert',
    icon: Megaphone,
  },
  {
    href: '/admin/departments',
    label: 'Manage Teams',
    icon: Building2,
  },
  {
    href: '/admin/analytics',
    label: 'Full Analytics',
    icon: SlidersHorizontal,
  },
];

export function QuickAdminCommandsWidget() {
  return (
    <Card className="py-0">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-[13.5px] font-semibold tracking-tight text-foreground">Administrative Shortcuts</h2>
      </div>
      <CardContent className="p-3.5">
        <div className="grid grid-cols-2 gap-2">
          {COMMANDS.map((cmd) => {
            const Icon = cmd.icon;
            return (
              <Link
                key={cmd.href}
                href={cmd.href}
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'flex h-9 w-full items-center justify-start gap-2 px-2.5 text-[12px] font-medium'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--accent-signal)]" aria-hidden="true" />
                <span className="truncate">{cmd.label}</span>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
