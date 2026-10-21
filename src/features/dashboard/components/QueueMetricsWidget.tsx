"use client";

import { Clock3, BarChart3, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';

interface DashboardStats {
  active: number;
  assigned: number;
  reported: number;
  totalVotes: number;
  verification: number;
}

export function QueueMetricsWidget({
  dashboard,
  isLoading,
}: {
  dashboard: DashboardStats;
  isLoading?: boolean;
}) {
  const router = useRouter();

  const metrics = [
    {
      label: 'Active Queue',
      value: dashboard.active,
      detail: `${dashboard.assigned} assigned, ${dashboard.reported} waiting`,
      icon: Clock3,
      color: 'text-warning',
      url: '/admin/issues?status=ACTIVE',
    },
    {
      label: 'Community Votes',
      value: dashboard.totalVotes,
      detail: 'Student support signals across issues',
      icon: BarChart3,
      color: 'text-info',
      url: '/admin/issues',
    },
    {
      label: 'Verification',
      value: dashboard.verification,
      detail: 'Waiting for student confirmation',
      icon: ShieldCheck,
      color: 'text-primary',
      url: '/admin/issues?status=VERIFICATION',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {metrics.map((item) => {
        const Icon = item.icon;

        return (
          <Card
            key={item.label}
            onClick={() => router.push(item.url)}
            className="cursor-pointer hover:border-primary/30 transition-all duration-300 group flex flex-col justify-between"
          >
            <CardContent className="p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-[13px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">{item.label}</p>
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary ring-1 ring-border">
                <Icon className={`h-4 w-4 ${item.color}`} />
              </div>
            </div>
            <div>
              <p className="text-3xl font-bold text-foreground">{isLoading ? '--' : item.value}</p>
              <p className="mt-1 text-[12px] leading-5 text-muted-foreground">{item.detail}</p>
            </div>
          </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
