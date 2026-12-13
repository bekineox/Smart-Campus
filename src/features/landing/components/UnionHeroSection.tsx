'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Info,
  MapPin,
  Megaphone,
  MessageSquarePlus,
  PlusCircle,
  Sparkles,
  Users,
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

const TICKER_ITEMS = [
  '28+ Active Student Clubs',
  'Weekly Student Union Town Halls',
  '24/7 Campus Care Intake',
  'Live Senate Advocacy Ballots',
  'Spring Club Micro-Grants Open',
  'Student-Verified Facility Fixes',
];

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
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE4E6] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#BE123C]">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        Urgent Notice
      </span>
    );
  }
  if (severity === 'MAINTENANCE') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#92400E]">
        <Wrench className="h-3 w-3" aria-hidden="true" />
        Campus Advisory
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#DAF1DE] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0F3D36]">
      <Info className="h-3 w-3" aria-hidden="true" />
      Union News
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
    <section
      aria-labelledby="hero-heading"
      className="relative flex w-full flex-col items-center pt-4 pb-10"
    >
      {/* Architectural Dot Grid & Subtle Geometric Horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-8 h-[460px] overflow-hidden"
      >
        <div className="absolute inset-0 opacity-50 bg-[radial-gradient(#8EB69B_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_68%_60%_at_50%_22%,#000_65%,transparent_100%)]" />
        <svg
          viewBox="0 0 1200 420"
          fill="none"
          className="absolute inset-x-0 top-0 mx-auto h-full w-full max-w-6xl opacity-45"
        >
          <motion.circle
            cx="600"
            cy="390"
            r="340"
            stroke="#8EB69B"
            strokeWidth="1"
            strokeDasharray="4 6"
            initial={reduceMotion ? { opacity: 0.5 } : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 0.5, scale: 1 }}
            transition={{ duration: 0.9, ease: EASE_OUT }}
          />
          <motion.circle
            cx="600"
            cy="390"
            r="230"
            stroke="#1CA88A"
            strokeOpacity="0.35"
            strokeWidth="1"
            initial={reduceMotion ? { opacity: 0.45 } : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 0.45, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.08, ease: EASE_OUT }}
          />
        </svg>
      </div>

      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        animate="visible"
        variants={staggerContainer}
        className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center"
      >
        {/* Eyebrow Pill */}
        <motion.div
          variants={fadeUp}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#8EB69B]/65 bg-white/90 px-3.5 py-1.5 shadow-[0_1px_2px_rgba(5,31,32,0.04)] backdrop-blur-xs"
        >
          <span className="relative flex h-2 w-2">
            {!reduceMotion && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1CA88A] opacity-75" />
            )}
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0F6B5B]" />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F3D36]">
            OFFICIAL CAMPUS STUDENT UNION PLATFORM
          </span>
        </motion.div>

        {/* Main Student Union Headline */}
        <motion.h1
          id="hero-heading"
          variants={fadeUp}
          className="max-w-3xl text-balance text-[34px] leading-[1.1] font-semibold tracking-[-0.032em] text-[#051F20] sm:text-[46px] md:text-[54px]"
        >
          Your Student Union, campus life, and student voice in one place.
        </motion.h1>

        <motion.p
          variants={fadeUp}
          className="mt-4 max-w-2xl text-balance text-[15px] leading-6 text-[#3E5C50] sm:text-[16.5px] sm:leading-7"
        >
          Discover weekly events, join student-led clubs, vote on campus priorities, and hold
          facilities accountable through Campus Care—the digital front door built for every
          student.
        </motion.p>

        {/* 4 Quick Action Buttons */}
        <motion.div
          variants={fadeUp}
          className="mt-8 grid w-full max-w-3xl grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <a
            href="#events"
            className="pressable icon-nudge-group inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0F6B5B] px-4 text-[13px] font-semibold text-white shadow-sm hover:bg-[#0F3D36] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Explore Events</span>
            <ArrowRight className="icon-nudge h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
          </a>

          <a
            href="#clubs"
            className="pressable inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#D7E7DE] bg-white px-4 text-[13px] font-medium text-[#051F20] shadow-[0_1px_2px_rgba(5,31,32,0.05)] hover:border-[#8EB69B] hover:bg-[#EAF4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <Users className="h-4 w-4 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
            <span>Join a Club</span>
          </a>

          <a
            href="#student-voice"
            className="pressable inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#D7E7DE] bg-white px-4 text-[13px] font-medium text-[#051F20] shadow-[0_1px_2px_rgba(5,31,32,0.05)] hover:border-[#8EB69B] hover:bg-[#EAF4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <MessageSquarePlus className="h-4 w-4 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
            <span>Voice an Idea</span>
          </a>

          <Link
            href="/student/report-issue"
            className="pressable inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#8EB69B]/75 bg-[#DAF1DE] px-4 text-[13px] font-semibold text-[#0F3D36] shadow-[0_1px_2px_rgba(5,31,32,0.05)] hover:bg-[#CFF5EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <PlusCircle className="h-4 w-4 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
            <span>Report a Campus Issue</span>
          </Link>
        </motion.div>

        {/* Subtle Campus Ticker */}
        <motion.div
          variants={fadeUp}
          className="marquee-pause-hover mt-6 w-full max-w-3xl overflow-hidden rounded-full border border-[#D7E7DE] bg-white/80 py-1.5 backdrop-blur-xs"
          aria-label="Student Union platform highlights"
        >
          <div className="animate-union-marquee flex w-max items-center gap-6 whitespace-nowrap px-4 text-[12px] font-medium text-[#3E5C50]">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
              <span key={`${item}-${idx}`} className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1CA88A]" aria-hidden="true" />
                <span>{item}</span>
              </span>
            ))}
          </div>
        </motion.div>
      </motion.div>

      {/* LIVE CAMPUS PULSE / ANNOUNCEMENTS BENTO DECK */}
      <motion.div
        id="campus-pulse"
        initial={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translateY(18px)' }}
        animate={{ opacity: 1, transform: 'translateY(0px)' }}
        transition={{ duration: 0.55, delay: 0.14, ease: EASE_OUT }}
        aria-labelledby="campus-pulse-heading"
        className="relative z-10 mx-auto mt-10 w-full max-w-6xl overflow-hidden rounded-2xl border border-[#D7E7DE] bg-white shadow-card-hover"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7E7DE] bg-[#EDF5F0] px-5 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Megaphone className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />
            <h2 id="campus-pulse-heading" className="text-[13.5px] font-semibold text-[#051F20]">
              Live Campus Pulse &amp; Announcements
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8EB69B]/50 bg-white px-2.5 py-0.5 text-[10.5px] font-semibold text-[#235347]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1CA88A]" />
              {hasLiveAdvisories ? 'Live Campus Advisory Feed' : 'Union & Campus Dispatch'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex items-center gap-1 rounded-full border border-[#D7E7DE] bg-white p-0.5 text-[11px]"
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
                    className={`pressable rounded-full px-2.5 py-0.5 font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] ${
                      active
                        ? 'bg-[#0F6B5B] text-white'
                        : 'text-[#3E5C50] hover:bg-[#EAF4EE] hover:text-[#051F20]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden items-center gap-2.5 text-[11.5px] text-[#3E5C50] sm:flex">
              <span>
                <strong className="font-semibold text-[#051F20]">{resolvedIssuesCount}</strong>{' '}
                resolved
              </span>
              <span className="text-[#8EB69B]">·</span>
              <span>
                <strong className="font-semibold text-[#0F6B5B]">{openIssuesCount}</strong> active
                fixes
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#D7E7DE] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left 7 cols: Union News & Urgent Campus Advisories */}
          <div className="p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F6B5B]">
                Union News &amp; Urgent Campus Notices
              </span>
              <Link
                href="/login"
                className="icon-nudge-group inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0F6B5B] hover:underline"
              >
                <span>All notices</span>
                <ArrowRight className="icon-nudge h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="space-y-3">
              <AnimatePresence mode="popLayout" initial={false}>
                {pulseItems.map((advisory) => (
                  <motion.article
                    key={advisory.id}
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: 'translateY(6px) scale(0.985)' }
                    }
                    animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: 'translateY(-4px) scale(0.985)' }
                    }
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="card-lift rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-3.5 hover:border-[#8EB69B] hover:bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AdvisoryBadge severity={advisory.severity} />
                        {advisory.departmentName && (
                          <span className="text-[11px] font-medium text-[#3E5C50]">
                            · {advisory.departmentName}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#3E5C50]">
                        <Clock3 className="h-3 w-3" aria-hidden="true" />
                        {formatAdvisoryAge(advisory.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-2 text-[14.5px] font-semibold text-[#051F20]">
                      {advisory.title}
                    </h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#3E5C50]">
                      {advisory.message}
                    </p>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* Right 5 cols: This Week's Spotlight Events + Union Highlights */}
          <div className="flex flex-col justify-between bg-[#F5F9F7]/55 p-5 lg:col-span-5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F6B5B]">
                  Upcoming This Week
                </span>
                <a
                  href="#events"
                  className="icon-nudge-group inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0F6B5B] hover:underline"
                >
                  <span>Full calendar</span>
                  <ArrowRight className="icon-nudge h-3 w-3" aria-hidden="true" />
                </a>
              </div>

              <div className="space-y-3">
                {featuredEvents.map((event) => {
                  const capacityRatio = Math.min(1, event.rsvpCount / event.capacity);
                  return (
                    <a
                      key={event.id}
                      href="#events"
                      className="card-lift block rounded-xl border border-[#D7E7DE] bg-white p-3.5 shadow-2xs hover:border-[#8EB69B] hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-[#EAF4EE] px-2 py-0.5 text-[10.5px] font-semibold text-[#235347]">
                          {event.category}
                        </span>
                        <span className="text-[11px] font-semibold text-[#0F6B5B]">
                          {event.dateLabel} · {event.timeLabel}
                        </span>
                      </div>
                      <h3 className="mt-2 text-[14.5px] font-semibold text-[#051F20]">
                        {event.title}
                      </h3>
                      <div className="mt-2 flex items-center justify-between text-[11.5px] text-[#3E5C50]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />
                          {event.venue}
                        </span>
                        <span className="font-semibold text-[#051F20]">
                          {event.rsvpCount}/{event.capacity} going
                        </span>
                      </div>
                      <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#EAF4EE]">
                        <div
                          className="h-full origin-left rounded-full bg-[#1CA88A] transition-transform duration-300 ease-[var(--ease-out)]"
                          style={{ transform: `scaleX(${capacityRatio})` }}
                        />
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#8EB69B]/55 bg-[#DAF1DE]/70 p-3.5">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#051F20]">
                      Union Transparency Report
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#235347]">
                      {resolvedIssuesCount} campus improvements verified &amp; closed with student
                      feedback.
                    </p>
                  </div>
                </div>
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B5B]"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                <motion.div
                  initial={reduceMotion ? false : { transform: 'scaleX(0)' }}
                  animate={{ transform: `scaleX(${resolutionRatio})` }}
                  transition={{ duration: 0.7, delay: 0.25, ease: EASE_OUT }}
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
