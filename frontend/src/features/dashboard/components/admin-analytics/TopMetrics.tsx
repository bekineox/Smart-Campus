"use client";

import Link from "next/link";
import { Activity, CheckCircle2, Clock3, TrendingUp } from "lucide-react";
import type { AnalyticsStats } from "./types";

export function TopMetrics({ stats }: { stats: AnalyticsStats }) {
  const items = [
    {
      label: "Total Reports",
      value: stats.total,
      detail: "Cumulative reports logged",
      icon: Activity,
      color: "text-[var(--accent-signal)]",
      href: "/admin/issues",
    },
    {
      label: "Active Queue",
      value: stats.activeQueue,
      detail: "Open reports awaiting closure",
      icon: Clock3,
      color: "text-[var(--color-status-progress-fg)]",
      href: "/admin/issues?status=ACTIVE",
    },
    {
      label: "Resolved Cases",
      value: stats.byStatus.RESOLVED,
      detail: "Verified & completed issues",
      icon: CheckCircle2,
      color: "text-[var(--color-status-resolved-fg)]",
      href: "/admin/issues?status=RESOLVED",
    },
    {
      label: "Resolution Rate",
      value: `${stats.resolutionRate}%`,
      detail: "Campus resolution share",
      icon: TrendingUp,
      color: "text-[var(--accent-signal)]",
      href: "/admin/issues",
    },
  ];

  return (
    <div className="mica-surface grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.label}
            href={item.href}
            className="group block p-4 transition-colors duration-150 hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12px] font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                {item.label}
              </p>
              <Icon className={`h-3.5 w-3.5 shrink-0 ${item.color}`} aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold leading-none tracking-tight tabular-nums text-foreground">
              {item.value}
            </p>
            <p className="mt-1.5 text-[11.5px] text-muted-foreground">{item.detail}</p>
          </Link>
        );
      })}
    </div>
  );
}
