'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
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
  const pulseItems = advisories.length > 0 ? advisories.slice(0, 3) : FALLBACK_PUBLIC_ADVISORIES;
  const featuredEvents = UPCOMING_EVENTS.slice(0, 2);

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex w-full flex-col items-center pt-4 pb-10"
    >
      {/* Radial Dot Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45 bg-[radial-gradient(#8EB69B_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_20%,#000_70%,transparent_100%)]"
      />

      <motion.div
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
        className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center"
      >
        {/* Eyebrow Pill */}
        <motion.div
          variants={fadeUp}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#8EB69B]/60 bg-[#DAF1DE] px-3.5 py-1 shadow-[0_1px_2px_rgba(5,31,32,0.04)]"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1CA88A] opacity-75" />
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
          className="max-w-3xl text-balance text-[32px] leading-[1.13] font-semibold tracking-[-0.03em] text-[#051F20] sm:text-[44px] md:text-[50px]"
        >
          Your Student Union, campus life, and student voice in one place.
        </motion.h1>

        <motion.p
          variants={fadeUp}
          className="mt-3.5 max-w-2xl text-balance text-[15px] leading-6 text-[#3E5C50] sm:text-[16px]"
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
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0F6B5B] px-4 text-[13px] font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#0F3D36] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Explore Events</span>
          </a>

          <a
            href="#clubs"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#D7E7DE] bg-white px-4 text-[13px] font-medium text-[#051F20] shadow-[0_1px_2px_rgba(5,31,32,0.05)] transition-all hover:-translate-y-0.5 hover:bg-[#EAF4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <Users className="h-4 w-4 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
            <span>Join a Club</span>
          </a>

          <a
            href="#student-voice"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#D7E7DE] bg-white px-4 text-[13px] font-medium text-[#051F20] shadow-[0_1px_2px_rgba(5,31,32,0.05)] transition-all hover:-translate-y-0.5 hover:bg-[#EAF4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <MessageSquarePlus className="h-4 w-4 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
            <span>Voice an Idea</span>
          </a>

          <Link
            href="/student/report-issue"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#8EB69B]/70 bg-[#DAF1DE] px-4 text-[13px] font-semibold text-[#0F3D36] shadow-[0_1px_2px_rgba(5,31,32,0.05)] transition-all hover:-translate-y-0.5 hover:bg-[#CFF5EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <PlusCircle className="h-4 w-4 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
            <span>Report a Campus Issue</span>
          </Link>
        </motion.div>

        <motion.p variants={fadeUp} className="mt-3.5 text-[12.5px] text-[#3E5C50]">
          Student Union Governance · 28+ Active Clubs · Live Campus Care Issue Tracking
        </motion.p>
      </motion.div>

      {/* LIVE CAMPUS PULSE / ANNOUNCEMENTS */}
      <motion.div
        id="campus-pulse"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        aria-labelledby="campus-pulse-heading"
        className="relative z-10 mx-auto mt-11 w-full max-w-6xl overflow-hidden rounded-2xl border border-[#D7E7DE] bg-white shadow-card-hover"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7E7DE] bg-[#EDF5F0] px-5 py-3">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />
            <h2 id="campus-pulse-heading" className="text-[13px] font-semibold text-[#051F20]">
              Live Campus Pulse &amp; Announcements
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#8EB69B]/50 bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#235347]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1CA88A]" />
              {hasLiveAdvisories ? 'Live CampusAdvisory Feed' : 'Union & Campus Dispatch'}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11.5px] text-[#3E5C50]">
            <span className="hidden sm:inline">
              <strong className="font-semibold text-[#051F20]">{resolvedIssuesCount}</strong>{' '}
              issues resolved
            </span>
            <span className="hidden sm:inline text-[#8EB69B]">·</span>
            <span>
              <strong className="font-semibold text-[#0F6B5B]">{openIssuesCount}</strong> active
              campus fixes
            </span>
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
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0F6B5B] hover:underline"
              >
                All notices
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="space-y-3">
              {pulseItems.map((advisory) => (
                <article
                  key={advisory.id}
                  className="rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-3.5 transition-colors hover:border-[#8EB69B]"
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
                </article>
              ))}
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
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#0F6B5B] hover:underline"
                >
                  Full calendar
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>

              <div className="space-y-3">
                {featuredEvents.map((event) => (
                  <div
                    key={event.id}
                    className="rounded-xl border border-[#D7E7DE] bg-white p-3.5 shadow-2xs"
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
                      <span className="font-medium text-[#051F20]">
                        {event.rsvpCount}/{event.capacity} going
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#8EB69B]/55 bg-[#DAF1DE]/70 p-3.5">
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
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
