'use client';

import {
  Award,
  CheckCircle2,
  Eye,
  Medal,
  ShieldCheck,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type {
  BadgeId,
  LeaderboardEntry,
  StudentBadge,
} from '@/features/dashboard/utils/campus-impact';

interface CampusFixItLeaderboardProps {
  impactScore: number;
  rank: number | null;
  studentsHelped: number;
  badges: StudentBadge[];
  leaderboard: LeaderboardEntry[];
  isLoading?: boolean;
}

const BADGE_ICONS: Record<BadgeId, typeof Award> = {
  'first-spotter': Eye,
  'campus-hero': Trophy,
  'trusted-verifier': ShieldCheck,
  'voice-multiplier': ThumbsUp,
  'fix-it-champion': CheckCircle2,
};

const RANK_STYLE: Record<number, string> = {
  1: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  2: 'bg-secondary text-secondary-foreground border-border',
  3: 'bg-orange-500/15 text-orange-700 border-orange-500/30 dark:text-orange-300',
};

export function CampusFixItLeaderboard({
  impactScore,
  rank,
  studentsHelped,
  badges,
  leaderboard,
  isLoading = false,
}: CampusFixItLeaderboardProps) {
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <Card className="py-0">
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <div>
          <h2 className="text-[14px] font-semibold text-foreground">
            Campus Fix-It Leaderboard
          </h2>
          <p className="text-[11px] text-muted-foreground">
            Civic badges &amp; top student spotters
          </p>
        </div>
        <Medal className="h-4 w-4 text-amber-500" aria-hidden="true" />
      </div>

      <CardContent className="space-y-4 p-4">
        {isLoading ? (
          <div className="space-y-2.5">
            <div className="h-14 animate-pulse rounded-lg bg-secondary" />
            <div className="h-24 animate-pulse rounded-lg bg-secondary" />
          </div>
        ) : (
          <>
            {/* Personal Impact Summary */}
            <div className="flex items-center justify-between rounded-xl border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/45 px-3.5 py-2.5">
              <div>
                <p className="text-[11px] font-medium text-muted-foreground">
                  Your Campus Impact
                </p>
                <p className="text-[14px] font-bold tabular-nums text-foreground">
                  {impactScore} pts
                  <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                    · {studentsHelped} helped
                  </span>
                </p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--surface-mint-border)]/60 bg-card/85 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-status-open-fg)] dark:border-primary/30 dark:bg-primary/15 dark:text-[#7FE0C7]">
                  {rank ? `Rank #${rank}` : 'Unranked'}
                </span>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                  {earnedCount}/{badges.length} badges
                </p>
              </div>
            </div>

            {/* Earned & Next Reputation Badges */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Your Badges
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {badges.map((badge) => {
                  const Icon = BADGE_ICONS[badge.id];
                  return (
                    <div
                      key={badge.id}
                      title={badge.description}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[12px] ${
                        badge.earned
                          ? 'border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/45 text-foreground'
                          : 'border-border/70 bg-background text-muted-foreground opacity-80'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            badge.earned ? 'text-primary dark:text-[#7FE0C7]' : 'text-muted-foreground'
                          }`}
                        />
                        <span className="truncate font-medium">{badge.title}</span>
                      </div>
                      <span
                        className={`shrink-0 text-[10.5px] font-semibold ${
                          badge.earned ? 'text-[var(--color-status-open-fg)] dark:text-[#7FE0C7]' : 'text-muted-foreground'
                        }`}
                      >
                        {badge.progressLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Campus Top Contributors */}
            <div className="space-y-2 border-t border-border/60 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Top Campus Contributors
              </p>
              {leaderboard.length === 0 ? (
                <p className="py-2 text-center text-[12px] text-muted-foreground">
                  Be the first student on this month&apos;s board.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {leaderboard.map((entry) => (
                    <li
                      key={entry.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[12px] ${
                        entry.isCurrentUser
                          ? 'border-[var(--surface-mint-border)] bg-[var(--surface-mint)]/40'
                          : 'border-border/70 bg-card'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10.5px] font-bold tabular-nums ${
                            RANK_STYLE[entry.rank] ?? 'border-border bg-secondary text-muted-foreground'
                          }`}
                        >
                          {entry.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-semibold text-foreground">
                              {entry.displayName}
                            </span>
                            {entry.isCurrentUser && (
                              <span className="rounded-full bg-[var(--surface-mint)] px-1.5 py-0.2 text-[10px] font-semibold text-[var(--color-status-open-fg)] dark:bg-primary/20 dark:text-[#7FE0C7]">
                                You
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[10.5px] text-muted-foreground">
                            {entry.topBadgeTitle ? `${entry.topBadgeTitle} · ` : ''}
                            {entry.resolvedCount} fixed · {entry.studentsHelped} helped
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-semibold tabular-nums text-foreground">
                        {entry.impactScore} pts
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
