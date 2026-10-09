"use client";

import { useRouter } from 'next/navigation';

interface StatusStats {
  reported: number;
  inProgress: number;
  verification: number;
  resolved: number;
  rejected: number;
}

export function StatusOverviewGrid({
  dashboard,
  isLoading,
}: {
  dashboard: StatusStats;
  isLoading?: boolean;
}) {
  const router = useRouter();

  const items = [
    { label: 'Reported', value: dashboard.reported, color: 'text-info', url: '/admin/issues?status=REPORTED' },
    { label: 'In Progress', value: dashboard.inProgress + dashboard.verification, color: 'text-warning', url: '/admin/issues?status=IN_PROGRESS' },
    { label: 'Resolved', value: dashboard.resolved, color: 'text-success', url: '/admin/issues?status=RESOLVED' },
    { label: 'Rejected', value: dashboard.rejected, color: 'text-destructive', url: '/admin/issues?status=REJECTED' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:w-[560px] shrink-0">
      {items.map((item) => (
        <div
          key={item.label}
          onClick={() => router.push(item.url)}
          className="flex flex-col justify-center rounded-lg border border-border bg-card px-4 py-3 shadow-sm cursor-pointer hover:border-primary/30 transition-colors group"
        >
          <p className="text-[12px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">{item.label}</p>
          <p className={`mt-1 text-2xl font-bold ${item.color}`}>{isLoading ? '--' : item.value}</p>
        </div>
      ))}
    </div>
  );
}
