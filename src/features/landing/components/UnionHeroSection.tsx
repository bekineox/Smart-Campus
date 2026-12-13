'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Info,
  MapPin,
  Wrench,
} from 'lucide-react';
import {
  EASE_OUT,
  FALLBACK_PUBLIC_ADVISORIES,
  UPCOMING_EVENTS,
  fadeUp,
  staggerContainer,
  type PublicAdvisoryItem,
} from '@/features/landing/union-data';

interface UnionHeroSectionProps {
  advisories: PublicAdvisoryItem[];
  hasLiveAdvisories: boolean;
  openIssuesCount: number;
  resolvedIssuesCount: number;
}

function formatAdvisoryAge(isoDate: string): string {
  const diffMins = Math.max(1, Math.round((Date.now() - new Date(isoDate).getTime()) / 60000));
  if (diffMins < 60) return `${diffMins}m ago`;
  const hours = Math.round(diffMins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function AdvisoryBadge({ severity }: { severity: PublicAdvisoryItem['severity'] }) {
  if (severity === 'EMERGENCY') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#BE123C]">
        <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
        Urgent
      </span>
    );
  }
  if (severity === 'MAINTENANCE') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
        <Wrench className="h-2.5 w-2.5" aria-hidden="true" />
        Advisory
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#C6E5DC] bg-[#EDF8F4] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0F6B5B]">
      <Info className="h-2.5 w-2.5" aria-hidden="true" />
      Union
    </span>
  );
}

export function UnionHeroSection({
  advisories,
  hasLiveAdvisories,
  openIssuesCount,
  resolvedIssuesCount,
}: UnionHeroSectionProps) {
  const reduceMotion = useReducedMotion();
  const [pulseFilter, setPulseFilter] = useState<'ALL' | 'UNION' | 'CARE'>('ALL');

  const rawPulseItems =
    advisories.length > 0 ? advisories.slice(0, 3) : FALLBACK_PUBLIC_ADVISORIES;

  const pulseItems = useMemo(() => {
    if (pulseFilter === 'ALL') return rawPulseItems;
    if (pulseFilter === 'CARE') {
      const care = rawPulseItems.filter((a) => a.severity !== 'INFO');
      return care.length > 0 ? care : rawPulseItems;
    }
    const union = rawPulseItems.filter((a) => a.severity === 'INFO');
    return union.length > 0 ? union : rawPulseItems;
  }, [pulseFilter, rawPulseItems]);

  const featuredEvents = UPCOMING_EVENTS.slice(0, 2);
  const totalTracked = Math.max(1, resolvedIssuesCount + openIssuesCount);
  const resolutionRatio = Math.min(1, Math.max(0.08, resolvedIssuesCount / totalTracked));

  return (
    <section aria-labelledby="hero-heading" className="relative border-b border-[#E4E7E6]">
      {/* Architectural Crosshair Corner Ticks (Vercel-style structural grid) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[9px] -left-[9px] hidden font-mono text-[15px] font-light text-[#B8C2BE] sm:block"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[9px] -right-[9px] hidden font-mono text-[15px] font-light text-[#B8C2BE] sm:block"
      >
        +
      </span>

      {/* Subtle architectural vertical hairline accents + fine grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[linear-gradient(to_right,#E4E7E6_1px,transparent_1px),linear-gradient(to_bottom,#E4E7E6_1px,transparent_1px)] [background-size:64px_64px] opacity-[0.35] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_40%,transparent_100%)]"
      />

      {/* HERO EDITORIAL BLOCK */}
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        animate="visible"
        variants={staggerContainer}
        className="relative z-10 mx-auto flex max-w-4xl flex-col items-center px-4 pt-16 pb-14 text-center sm:px-8 sm:pt-24 sm:pb-16"
      >
        <motion.div
          variants={fadeUp}
          className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#E4E7E6] bg-white px-3.5 py-1 shadow-[0_1px_2px_rgba(10,15,14,0.04)]"
        >
          <span className="relative flex h-2 w-2">
            {!reduceMotion && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
            )}
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0F6B5B]" />
          </span>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#37423F]">
            OFFICIAL CAMPUS STUDENT UNION PLATFORM
          </span>
        </motion.div>

        <motion.h1
          id="hero-heading"
          variants={fadeUp}
          className="max-w-4xl text-balance text-[38px] leading-[1.06] font-semibold tracking-[-0.04em] text-[#0A0F0E] sm:text-[56px] lg:text-[64px]"
        >
          Your Student Union, campus life,{' '}
          <span className="text-[#5C6B66]">and student voice in one place.</span>
        </motion.h1>

        <motion.p
          variants={fadeUp}
          className="mt-5 max-w-2xl text-balance text-[16px] leading-7 text-[#52605C] sm:text-[18px]"
        >
          Discover weekly events, join student-led clubs, vote on Senate priorities, and hold
          facilities accountable with Campus Care.
        </motion.p>

        {/* Decisive Primary & Secondary Actions */}
        <motion.div
          variants={fadeUp}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <a
            href="#events"
            className="pressable icon-nudge-group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0A0F0E] px-6 text-[13.5px] font-medium text-white hover:bg-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <span>Explore Events</span>
            <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
          </a>

          <Link
            href="/student/report-issue"
            className="pressable inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#D4DCD9] bg-white px-6 text-[13.5px] font-medium text-[#0A0F0E] hover:border-[#0F6B5B] hover:bg-[#F4F6F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <span>Report a Campus Issue</span>
            <ArrowUpRight className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />
          </Link>
        </motion.div>

        {/* Clean Secondary Quick-Jump Links */}
        <motion.div
          variants={fadeUp}
          className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-[#52605C]"
        >
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#7A8783]">
            Quick jump
          </span>
          <span aria-hidden="true" className="text-[#D4DCD9]">
            /
          </span>
          <a
            href="#clubs"
            className="font-medium text-[#0A0F0E] underline decoration-[#D4DCD9] underline-offset-4 transition-colors hover:text-[#0F6B5B] hover:decoration-[#0F6B5B]"
          >
            Join a Club
          </a>
          <span aria-hidden="true" className="text-[#D4DCD9]">
            ·
          </span>
          <a
            href="#student-voice"
            className="font-medium text-[#0A0F0E] underline decoration-[#D4DCD9] underline-offset-4 transition-colors hover:text-[#0F6B5B] hover:decoration-[#0F6B5B]"
          >
            Voice an Idea
          </a>
        </motion.div>
      </motion.div>

      {/* ARCHITECTURAL TELEMETRY RAIL */}
      <div className="relative z-10 grid grid-cols-2 border-y border-[#E4E7E6] bg-[#FAFAFA]/70 md:grid-cols-4 md:divide-x md:divide-[#E4E7E6]">
        <div className="border-b border-[#E4E7E6] px-6 py-4 md:border-b-0">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#667570]">
            Active Orgs
          </span>
          <div className="mt-1 text-[22px] font-semibold tracking-tight tabular-nums text-[#0A0F0E]">
            28+
          </div>
        </div>
        <div className="border-b border-l border-[#E4E7E6] px-6 py-4 md:border-b-0 md:border-l-0">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#667570]">
            Issues Resolved
          </span>
          <div className="mt-1 text-[22px] font-semibold tracking-tight tabular-nums text-[#0F6B5B]">
            {resolvedIssuesCount}
          </div>
        </div>
        <div className="px-6 py-4">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#667570]">
            Active Fixes
          </span>
          <div className="mt-1 text-[22px] font-semibold tracking-tight tabular-nums text-[#0A0F0E]">
            {openIssuesCount}
          </div>
        </div>
        <div className="border-l border-[#E4E7E6] px-6 py-4 md:border-l-0">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#667570]">
            Median Dispatch
          </span>
          <div className="mt-1 text-[22px] font-semibold tracking-tight tabular-nums text-[#0A0F0E]">
            18m
          </div>
        </div>
      </div>

      {/* LIVE CAMPUS PULSE & ANNOUNCEMENTS CONSOLE */}
      <motion.div
        id="campus-pulse"
        initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
        animate={{ opacity: 1, transform: 'translateY(0px)' }}
        transition={{ duration: 0.5, delay: 0.12, ease: EASE_OUT }}
        aria-labelledby="campus-pulse-heading"
        className="relative z-10 bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7E6] bg-[#FAFAFA] px-5 py-3.5 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#10B981]" aria-hidden="true" />
            <h2
              id="campus-pulse-heading"
              className="text-[13.5px] font-semibold tracking-tight text-[#0A0F0E]"
            >
              Live Campus Pulse &amp; Announcements
            </h2>
            <span className="rounded-full border border-[#E4E7E6] bg-white px-2.5 py-0.5 font-mono text-[10.5px] text-[#52605C]">
              {hasLiveAdvisories ? 'LIVE FEED' : 'UNION DISPATCH'}
            </span>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-full border border-[#E4E7E6] bg-white p-0.5 text-[11.5px]"
            role="group"
            aria-label="Filter campus pulse notices"
          >
            {[
              { key: 'ALL', label: 'All' },
              { key: 'UNION', label: 'Union' },
              { key: 'CARE', label: 'Facilities' },
            ].map((tab) => {
              const active = pulseFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPulseFilter(tab.key as 'ALL' | 'UNION' | 'CARE')}
                  aria-pressed={active}
                  className={`pressable rounded-full px-3 py-1 font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] ${
                    active
                      ? 'bg-[#0A0F0E] text-white'
                      : 'text-[#52605C] hover:text-[#0A0F0E]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#E4E7E6] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left 7 cols: Clean Editorial Dispatch Rows */}
          <div className="divide-y divide-[#E4E7E6] lg:col-span-7">
            <div className="flex items-center justify-between px-5 py-3 sm:px-8">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#52605C]">
                Union News &amp; Notices
              </span>
              <Link
                href="/login"
                className="icon-nudge-group inline-flex items-center gap-1 text-[12px] font-medium text-[#0F6B5B] hover:text-[#0A0F0E]"
              >
                <span>All notices</span>
                <ArrowRight className="icon-nudge h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <AnimatePresence mode="popLayout" initial={false}>
              {pulseItems.map((advisory) => (
                <motion.article
                  key={advisory.id}
                  initial={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, transform: 'translateY(6px)' }
                  }
                  animate={{ opacity: 1, transform: 'translateY(0px)' }}
                  exit={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, transform: 'translateY(-4px)' }
                  }
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="px-5 py-4 transition-colors duration-150 hover:bg-[#FAFAFA] sm:px-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AdvisoryBadge severity={advisory.severity} />
                      {advisory.departmentName && (
                        <span className="text-[11.5px] font-medium text-[#667570]">
                          {advisory.departmentName}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#667570]">
                      <Clock3 className="h-3 w-3" aria-hidden="true" />
                      {formatAdvisoryAge(advisory.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-[15px] font-semibold tracking-tight text-[#0A0F0E]">
                    {advisory.title}
                  </h3>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#52605C]">
                    {advisory.message}
                  </p>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>

          {/* Right 5 cols: Spotlight Events & Transparency Bar */}
          <div className="flex flex-col justify-between bg-[#FAFAFA]/60 lg:col-span-5">
            <div className="divide-y divide-[#E4E7E6]">
              <div className="flex items-center justify-between px-5 py-3 sm:px-7">
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#52605C]">
                  Upcoming This Week
                </span>
                <a
                  href="#events"
                  className="icon-nudge-group inline-flex items-center gap-1 text-[12px] font-medium text-[#0F6B5B] hover:text-[#0A0F0E]"
                >
                  <span>Full calendar</span>
                  <ArrowRight className="icon-nudge h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              {featuredEvents.map((event) => {
                const capacityRatio = Math.min(1, event.rsvpCount / event.capacity);
                return (
                  <a
                    key={event.id}
                    href="#events"
                    className="block px-5 py-4 transition-colors duration-150 hover:bg-white sm:px-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F6B5B]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#0F6B5B]">
                        {event.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#52605C]">
                        <CalendarDays className="h-3 w-3 text-[#0F6B5B]" aria-hidden="true" />
                        {event.dateLabel} · {event.timeLabel}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-[15px] font-semibold tracking-tight text-[#0A0F0E]">
                      {event.title}
                    </h3>
                    <div className="mt-2 flex items-center justify-between text-[12px] text-[#52605C]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />
                        {event.venue}
                      </span>
                      <span className="font-mono text-[11.5px] font-medium tabular-nums text-[#0A0F0E]">
                        {event.rsvpCount}/{event.capacity} going
                      </span>
                    </div>
                    <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#E4E7E6]">
                      <div
                        className="h-full origin-left rounded-full bg-[#0F6B5B] transition-transform duration-300 ease-[var(--ease-out)]"
                        style={{ transform: `scaleX(${capacityRatio})` }}
                      />
                    </div>
                  </a>
                );
              })}
            </div>

            <div className="border-t border-[#E4E7E6] bg-[#F2F7F5] px-5 py-4 sm:px-7">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold text-[#0A0F0E]">
                    Union Transparency Report
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#52605C]">
                    {resolvedIssuesCount} campus improvements verified &amp; closed with student
                    feedback.
                  </p>
                </div>
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B5B]"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[#DCE6E2]">
                <motion.div
                  initial={reduceMotion ? false : { transform: 'scaleX(0)' }}
                  animate={{ transform: `scaleX(${resolutionRatio})` }}
                  transition={{ duration: 0.7, delay: 0.2, ease: EASE_OUT }}
                  className="h-full origin-left rounded-full bg-[#0F6B5B]"
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
