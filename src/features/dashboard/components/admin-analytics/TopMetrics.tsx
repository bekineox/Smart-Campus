"use client";

import Link from "next/link";
import { Activity, CheckCircle2, Clock3, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { AnalyticsStats } from "./types";

export function TopMetrics({ stats }: { stats: AnalyticsStats }) {
  const items = [
    {
      label: "Total Reports",
      value: stats.total,
      detail: "Cumulative reports logged",
      icon: Activity,
      color: "text-primary dark:text-[#7FE0C7]",
      bg: "bg-[var(--surface-mint)]",
      href: "/admin/issues",
    },
    {
      label: "Active Queue",
      value: stats.activeQueue,
      detail: "Open reports awaiting closure",
      icon: Clock3,
      color: "text-amber-700 dark:text-amber-300",
      bg: "bg-amber-500/10",
      href: "/admin/issues?status=ACTIVE",
    },
    {
      label: "Resolved Cases",
      value: stats.byStatus.RESOLVED,
      detail: "Verified & completed issues",
      icon: CheckCircle2,
      color: "text-emerald-700 dark:text-[#7FE0C7]",
      bg: "bg-[var(--surface-mint)]",
      href: "/admin/issues?status=RESOLVED",
    },
    {
      label: "Resolution Rate",
      value: `${stats.resolutionRate}%`,
      detail: "Campus resolution share",
      icon: TrendingUp,
      color: "text-primary dark:text-[#7FE0C7]",
      bg: "bg-[var(--surface-mint)]",
      href: "/admin/issues",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, index) => {
        const Icon = item.icon;
        const isFeatured = index === 0;
        return (
          <Link key={item.label} href={item.href} className="group block h-full">
            <Card
              variant={isFeatured ? "mint" : "default"}
              className="h-full py-0 transition-all hover:border-primary/35 hover:shadow-card-hover"
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className={`text-[12.5px] font-medium transition-colors group-hover:text-foreground ${isFeatured ? "text-secondary-foreground" : "text-muted-foreground"}`}>
                    {item.label}
                  </p>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isFeatured
                        ? "border-[var(--surface-mint-border)]/50 bg-card/80"
                        : `border-border/60 ${item.bg}`
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${item.color}`} aria-hidden="true" />
                  </div>
                </div>
                <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight tabular-nums text-foreground">
                  {item.value}
                </p>
                <p className="mt-2 text-[12px] text-muted-foreground">{item.detail}</p>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
