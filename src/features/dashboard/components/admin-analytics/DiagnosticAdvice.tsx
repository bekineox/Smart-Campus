"use client";

import Link from "next/link";
import { ArrowUpRight, Clock3, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalyticsStats } from "./types";

export function DiagnosticAdvice({ stats }: { stats: AnalyticsStats }) {
  const unassignedCount = stats.byStatus.REPORTED ?? 0;
  const verificationCount = stats.byStatus.VERIFICATION ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[15px] font-semibold">Operational Summary</CardTitle>
        <CardDescription className="text-[12px]">
          Live queue bottlenecks and verification actions derived from campus metrics.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-[12.5px] leading-relaxed text-muted-foreground">
        <Link
          href="/admin/assignments"
          className="group block rounded-xl border border-[var(--surface-mint-border)]/45 bg-[var(--surface-mint)]/25 p-3.5 transition-colors hover:border-[var(--surface-mint-border)] hover:bg-[var(--surface-mint)]/50"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground group-hover:text-primary transition-colors">
              <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Active &amp; Unassigned Queue
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <p className="mt-1">
            {unassignedCount > 0
              ? `${unassignedCount} reported issue${unassignedCount === 1 ? "" : "s"} await department routing out of ${stats.activeQueue} active cases.`
              : `All ${stats.activeQueue} active issues are routed to operational teams.`}
          </p>
        </Link>

        <Link
          href="/admin/issues?status=VERIFICATION"
          className="group block rounded-xl border border-[var(--surface-mint-border)]/45 bg-[var(--surface-mint)]/25 p-3.5 transition-colors hover:border-[var(--surface-mint-border)] hover:bg-[var(--surface-mint)]/50"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground group-hover:text-primary transition-colors">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Resolution &amp; Verification Health
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <p className="mt-1">
            Campus resolution rate is {stats.resolutionRate}%.{" "}
            {verificationCount > 0
              ? `${verificationCount} completed fix${verificationCount === 1 ? " awaits" : "es await"} student verification.`
              : "No completed repairs are stalled awaiting student verification."}
          </p>
        </Link>
      </CardContent>
    </Card>
  );
}
