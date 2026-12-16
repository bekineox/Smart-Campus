'use client';

import React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { CampusActivityItem } from '../activities-data';
import { EASE_OUT } from '../union-data';

export function EventDetailsHeroAndOverview({ event }: { event: CampusActivityItem }) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      {/* SECTION A — EVENT HERO */}
      <section className="relative flex min-h-[75vh] items-end overflow-hidden bg-[#09090D] text-white">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={event.image}
            alt={event.imageAlt}
            className="h-full w-full object-cover opacity-60"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#111116]/85 to-[#09090D]/55"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-[1.2px]"
          >
            <Link href="/" className="text-zinc-300 transition-colors hover:text-[#93C5FD]">
              Home
            </Link>
            <span className="text-[#93C5FD]" aria-hidden="true">
              /
            </span>
            <Link
              href="/activities"
              className="text-zinc-300 transition-colors hover:text-[#93C5FD]"
            >
              Activities
            </Link>
            <span className="text-[#93C5FD]" aria-hidden="true">
              /
            </span>
            <span className="text-[#93C5FD]">Event Details</span>
          </nav>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            transition={{ duration: 0.65, ease: EASE_OUT }}
            className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12"
          >
            <div className="flex flex-col gap-4 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#93C5FD]">
                  {event.category}
                </span>
                <span className="rounded-md bg-[#DEF7E8] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)]">
                  {event.status}
                </span>
              </div>

              <h1 className="text-balance text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-white md:text-[56px] md:leading-[62px]">
                {event.title}
              </h1>

              <p className="max-w-2xl text-pretty text-[17px] leading-[28px] text-zinc-300 sm:text-[18px]">
                {event.summary}
              </p>
            </div>

            <div className="flex flex-col gap-2 rounded-md border border-white/10 bg-[#111116] p-6 lg:col-span-4">
              <p className="text-[14px] leading-[22px] tabular-nums text-zinc-100">
                Date &amp; Time: {event.dateLabel} · {event.timeLabel}
              </p>
              <p className="text-[14px] leading-[22px] text-zinc-100">Venue: {event.venue}</p>
              <p className="text-[14px] leading-[22px] text-zinc-100">
                Organizer: {event.organizer}
              </p>
              <a
                href="#event-registration"
                className="pressable mt-2 inline-flex w-full items-center justify-center rounded-md bg-primary px-6 py-3.5 text-[14px] font-medium tracking-[0.2px] text-primary-foreground transition-colors duration-150 hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
              >
                Register for Event
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION B & C — OVERVIEW + SESSION TIMELINE (WARM IVORY) */}
      <section className="bg-background py-16 text-foreground md:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-6 md:px-12 lg:grid-cols-12 lg:gap-12">
          {/* Event Overview */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              Event Overview
            </span>
            <h2 className="text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-foreground md:text-[40px] md:leading-[46px]">
              About this gathering
            </h2>
            <p className="text-pretty text-[17px] leading-[28px] text-muted-foreground">
              {event.overviewParagraph}
            </p>

            <div className="grid grid-cols-1 gap-6 border-t border-border pt-6 sm:grid-cols-2">
              <div>
                <h3 className="text-[16px] leading-6 font-semibold text-foreground">
                  Event Objectives
                </h3>
                <p className="mt-1 text-[14px] leading-[22px] text-muted-foreground">
                  {event.objectives}
                </p>
              </div>
              <div>
                <h3 className="text-[16px] leading-6 font-semibold text-foreground">
                  Participation Requirements
                </h3>
                <p className="mt-1 text-[14px] leading-[22px] text-muted-foreground">
                  {event.requirements}
                </p>
              </div>
              <div>
                <h3 className="text-[16px] leading-6 font-semibold text-foreground">
                  Speakers &amp; Performers
                </h3>
                <p className="mt-1 text-[14px] leading-[22px] text-muted-foreground">{event.speakers}</p>
              </div>
              <div>
                <h3 className="text-[16px] leading-6 font-semibold text-foreground">
                  Organizer Contact
                </h3>
                <p className="mt-1 text-[14px] leading-[22px] text-muted-foreground">
                  {event.organizer} · {event.contactEmail}
                </p>
              </div>
            </div>
          </div>

          {/* Session Timeline */}
          <aside className="rounded-md border border-border bg-card p-7 lg:col-span-5">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              Program Schedule
            </span>
            <h2 className="mt-1 mb-6 text-[24px] leading-[30px] font-medium text-foreground">
              Session Timeline
            </h2>

            <div className="divide-y divide-border border-t border-border">
              {event.schedule.map((slot) => (
                <div key={`${slot.time}-${slot.title}`} className="flex flex-col gap-1 py-4">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.8px] tabular-nums text-[var(--accent-signal-foreground)]">
                    {slot.time}
                  </span>
                  <h3 className="text-[16px] leading-6 font-semibold text-foreground">
                    {slot.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-muted-foreground">{slot.description}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
