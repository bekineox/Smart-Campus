'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertOctagon, Clock, Info, Wrench, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fetchWithAuth } from '@/lib/api';
import { formatAudienceLabel } from '@/features/notifications/utils/advisory-targeting';

export interface ActiveAdvisoryItem {
  id: string;
  title: string;
  message: string;
  audience: 'ALL' | 'STUDENTS' | 'STAFF' | 'MANAGERS' | 'DEPARTMENT';
  severity: 'INFO' | 'MAINTENANCE' | 'EMERGENCY';
  departmentId?: string | null;
  department?: { id: string; name: string } | null;
  expiresAt?: string | null;
  createdAt: string;
}

const SEVERITY_STYLES: Record<
  ActiveAdvisoryItem['severity'],
  {
    container: string;
    badge: string;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  EMERGENCY: {
    container: 'border-rose-500/30 bg-rose-500/10 text-rose-950 dark:text-rose-100',
    badge: 'bg-rose-600 text-white',
    label: 'Emergency Outage',
    Icon: AlertOctagon,
  },
  MAINTENANCE: {
    container: 'border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-100',
    badge: 'bg-amber-700 text-white',
    label: 'Planned Maintenance',
    Icon: Wrench,
  },
  INFO: {
    container: 'border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] text-foreground',
    badge: 'bg-primary text-primary-foreground',
    label: 'Campus Notice',
    Icon: Info,
  },
};

function formatExpiryTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Renders active, pinned campus advisories and outage notices matching the current user's role/department.
 */
export function ActiveAdvisoryBanner() {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());

  const { data } = useQuery<{ advisories: ActiveAdvisoryItem[] }>({
    queryKey: ['active-advisories'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/advisories?scope=active', {
        credentials: 'include',
      });
      if (!res.ok) return { advisories: [] };
      return res.json();
    },
    staleTime: 60_000,
    refetchInterval: 120_000,
  });

  const visibleAdvisories = useMemo(() => {
    const list = data?.advisories ?? [];
    return list.filter((item) => !dismissedIds.has(item.id));
  }, [data?.advisories, dismissedIds]);

  if (visibleAdvisories.length === 0) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Active campus advisories"
      className="border-b border-border bg-background/80 px-4 py-2 lg:px-6 print:hidden"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2">
        {visibleAdvisories.map((advisory) => {
          const style = SEVERITY_STYLES[advisory.severity] ?? SEVERITY_STYLES.INFO;
          const Icon = style.Icon;
          const expiryLabel = advisory.expiresAt ? formatExpiryTime(advisory.expiresAt) : '';

          return (
            <div
              key={advisory.id}
              className={cn(
                'flex items-start justify-between gap-3 rounded-md border px-3 py-2 text-xs',
                style.container
              )}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        'inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide',
                        style.badge
                      )}
                    >
                      {style.label}
                    </span>
                    <span className="text-[12.5px] font-semibold">{advisory.title}</span>
                    <span className="rounded-md border border-current/20 px-1.5 py-0.5 font-mono text-[10px] font-medium opacity-80">
                      {formatAudienceLabel(advisory.audience, advisory.department?.name)}
                    </span>
                    {expiryLabel && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10.5px] opacity-80">
                        <Clock className="h-3 w-3" />
                        Until {expiryLabel}
                      </span>
                    )}
                  </div>
                  <p className="text-[12.5px] leading-snug opacity-90">{advisory.message}</p>
                </div>
              </div>

              <button
                type="button"
                aria-label={`Dismiss ${advisory.title}`}
                onClick={() =>
                  setDismissedIds((prev) => {
                    const next = new Set(prev);
                    next.add(advisory.id);
                    return next;
                  })
                }
                className="rounded p-1 opacity-70 transition-opacity hover:bg-foreground/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
