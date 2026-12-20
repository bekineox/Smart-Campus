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
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      {items.map((item, idx) => {
        const Icon = item.icon;
        const isHero = idx === 0;
        return (
          <Link
            key={item.label}
            href={item.href}
            className={`group block rounded-[22px] p-5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isHero
                ? 'hero-kpi-card hover:opacity-95'
                : 'elevation-primary hover:bg-[var(--surface-hover)]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <p
                className={`text-[12.5px] font-medium transition-colors ${
                  isHero ? 'opacity-75' : 'text-muted-foreground group-hover:text-foreground'
                }`}
              >
                {item.label}
              </p>
              <Icon
                className={`h-4 w-4 shrink-0 ${isHero ? 'opacity-70' : item.color}`}
                aria-hidden="true"
              />
            </div>
            <p className="mt-3 text-[32px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
              {item.value}
            </p>
            <p className={`mt-2 text-[12px] ${isHero ? 'opacity-65' : 'text-muted-foreground'}`}>
              {item.detail}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
