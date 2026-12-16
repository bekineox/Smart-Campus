'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { Card, CardContent } from '@/components/ui/card';

export interface VerifiedFixItem {
  id: string;
  title: string;
  category: string;
  location: string;
  createdAt: string;
  updatedAt: string;
  beforeImageUrl: string | null;
  afterImageUrl: string | null;
  affectedStudentsCount: number;
  rating: number | null;
  resolutionFeedback: string | null;
  departmentName: string | null;
  reporterDisplayName: string;
}

interface VerifiedImpactFeedProps {
  items: VerifiedFixItem[];
  awaitingVerification?: Array<{ id: string; title: string }>;
  isLoading?: boolean;
}

type PhotoViewMode = 'split' | 'after' | 'before';

function BeforeAfterVisual({ item }: { item: VerifiedFixItem }) {
  const hasBefore = Boolean(item.beforeImageUrl);
  const hasAfter = Boolean(item.afterImageUrl);
  const [mode, setMode] = useState<PhotoViewMode>(
    hasBefore && hasAfter ? 'split' : hasAfter ? 'after' : 'before'
  );

  if (!hasBefore && !hasAfter) {
    return (
      <div className="architectural-grid relative flex h-34 items-center justify-center border-b border-border bg-muted/25 px-4">
        <div className="flex flex-col items-center gap-1.5 text-center">
          <CategoryIconBadge category={item.category} size="md" />
          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--color-status-resolved-border)] bg-[var(--color-status-resolved)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--color-status-resolved-fg)]">
            <CheckCircle2 className="h-3 w-3" />
            Verified Resolved{item.departmentName ? ` · ${item.departmentName}` : ''}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-38 overflow-hidden border-b border-border bg-muted/40">
      {mode === 'split' && hasBefore && hasAfter ? (
        <div className="grid h-full grid-cols-2 divide-x divide-background/80">
          <div className="relative h-full overflow-hidden">
            <img
              src={item.beforeImageUrl!}
              alt={`Before repair: ${item.title}`}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-2 left-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
              Before
            </span>
          </div>
          <div className="relative h-full overflow-hidden">
            <img
              src={item.afterImageUrl!}
              alt={`After repair: ${item.title}`}
              className="h-full w-full object-cover"
            />
            <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-emerald-700 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
              <CheckCircle2 className="h-2.5 w-2.5" />
              After
            </span>
          </div>
        </div>
      ) : (
        <div className="relative h-full w-full overflow-hidden">
          <img
            src={(mode === 'before' && hasBefore ? item.beforeImageUrl : item.afterImageUrl ?? item.beforeImageUrl)!}
            alt={`${mode === 'before' ? 'Before' : 'After'} repair: ${item.title}`}
            className="h-full w-full object-cover"
          />
          <span
            className={`absolute bottom-2 left-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white ${
              mode === 'before' ? 'bg-black/75' : 'bg-emerald-700'
            }`}
          >
            {mode === 'before' ? 'Before' : 'After Fix ✓'}
          </span>
        </div>
      )}

      {hasBefore && hasAfter && (
        <div
          className="acrylic-surface absolute top-2 right-2 inline-flex rounded-md p-0.5 font-mono text-[10px] font-semibold"
          role="group"
          aria-label="Compare before and after photos"
        >
          {(['split', 'after', 'before'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setMode(option);
              }}
              className={`rounded px-1.5 py-0.5 capitalize transition-colors ${
                mode === option
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function VerifiedImpactFeed({
  items,
  awaitingVerification = [],
  isLoading = false,
}: VerifiedImpactFeedProps) {
  const visibleItems = items.slice(0, 3);

  return (
    <section aria-labelledby="verified-impact-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2
              id="verified-impact-heading"
              className="text-[15px] font-semibold tracking-tight text-foreground"
            >
              You Spoke, We Fixed
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--color-status-resolved-border)] bg-[var(--color-status-resolved)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--color-status-resolved-fg)]">
              <Sparkles className="h-3 w-3" />
              Verified Impact
            </span>
          </div>
          <p className="text-[12px] text-muted-foreground">
            Recently resolved campus repairs with before-and-after completion proof
          </p>
        </div>

        <div className="flex items-center gap-3">
          {awaitingVerification.length > 0 && (
            <Link
              href={`/student/issues/${awaitingVerification[0].id}`}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-signal)]/30 bg-[var(--accent-signal-soft)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--accent-signal-foreground)] transition-colors hover:bg-[var(--accent-signal)]/20"
            >
              {awaitingVerification.length} fix awaiting your verification
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
          <Link
            href="/student/issues?status=RESOLVED"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-signal-foreground)] hover:underline"
          >
            All resolved
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-60 animate-pulse rounded-lg border border-border bg-muted/40" />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <Card className="py-6">
          <CardContent className="text-center text-[13px] text-muted-foreground">
            Completed repairs with before/after photos will appear here as campus teams close issues.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const isHeroImpact = item.affectedStudentsCount >= 20;
            return (
              <Card
                key={item.id}
                className="group flex flex-col overflow-hidden py-0 transition-[border-color,background-color] duration-150 hover:border-[var(--border-hover)]"
              >
                <BeforeAfterVisual item={item} />

                <CardContent className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground/80">
                        {item.departmentName ?? item.category.replaceAll('_', ' ')}
                      </span>
                      <span className="tabular-nums">{formatRelativeTime(item.updatedAt)}</span>
                    </div>

                    <Link
                      href={`/student/issues/${item.id}`}
                      className="line-clamp-1 text-[14px] font-semibold text-foreground transition-colors group-hover:text-[var(--accent-signal-foreground)]"
                    >
                      {item.title}
                    </Link>

                    <p className="flex items-center gap-1 truncate text-[12px] text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[11.5px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                          isHeroImpact
                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            : 'border-border bg-secondary text-foreground'
                        }`}
                      >
                        <Users className="h-3 w-3" />
                        {item.affectedStudentsCount} helped
                      </span>
                      {item.rating ? (
                        <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-amber-600 dark:text-amber-400">
                          <Star className="h-3 w-3 fill-current" />
                          {item.rating}/5
                        </span>
                      ) : null}
                    </div>

                    <Link
                      href={`/student/issues/${item.id}`}
                      className="inline-flex items-center gap-1 font-medium text-[var(--accent-signal-foreground)] hover:underline"
                    >
                      View proof
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
