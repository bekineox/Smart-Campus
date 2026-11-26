import { Building2, Megaphone, SlidersHorizontal, Sparkles, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const COMMANDS = [
  {
    href: '/admin/assignments',
    label: 'Assign Issues',
    icon: UserPlus,
    iconBg: 'bg-[#EBF3FF] text-[#1D63DC] dark:bg-blue-500/15 dark:text-blue-400',
  },
  {
    href: '/admin/announcements',
    label: 'Broadcast Alert',
    icon: Megaphone,
    iconBg: 'bg-[#FEF6E6] text-[#D97706] dark:bg-amber-500/15 dark:text-amber-400',
  },
  {
    href: '/admin/departments',
    label: 'Manage Teams',
    icon: Building2,
    iconBg: 'bg-[#EAFBF0] text-[#16A34A] dark:bg-emerald-500/15 dark:text-emerald-400',
  },
  {
    href: '/admin/profile',
    label: 'System Config',
    icon: SlidersHorizontal,
    iconBg: 'bg-[#F3EEFF] text-[#7C3AED] dark:bg-violet-500/15 dark:text-violet-400',
  },
];

export function QuickAdminCommandsWidget() {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-[13px] font-semibold text-muted-foreground">Quick Admin Commands</p>
          <Sparkles className="h-4 w-4 text-primary" />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {COMMANDS.map((cmd) => {
            const Icon = cmd.icon;
            return (
              <Link
                key={cmd.href}
                href={cmd.href}
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'flex h-11 w-full items-center justify-start gap-2.5 px-3 text-xs font-semibold hover:bg-secondary/70 transition-colors'
                )}
              >
                <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-md', cmd.iconBg)}>
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="truncate">{cmd.label}</span>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
