'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarPlus, Check, Link2 } from 'lucide-react';
import { CampusActivityItem } from '../activities-data';
import { EASE_OUT, MOTION_DURATION } from '../union-data';
import { HeroBackdropScrim } from './HeroBackdropScrim';

function downloadEventIcs(event: CampusActivityItem): void {
  if (typeof window === 'undefined' || typeof Blob === 'undefined') return;
  const parsed = Date.parse(event.dateLabel);
  const dt = Number.isNaN(parsed) ? new Date() : new Date(parsed);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const dateStamp = `${y}${m}${d}`;
  const safe = (v: string) => v.replace(/[\r\n,;]/g, ' ').trim();
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AMU Student Union//Campus Activities//EN',
    'BEGIN:VEVENT',
    `UID:${event.slug}@amu.edu.et`,
    `DTSTART;VALUE=DATE:${dateStamp}`,
    `SUMMARY:${safe(event.title)}`,
    `LOCATION:${safe(`${event.venue}, ${event.campusLocation}`)}`,
    `DESCRIPTION:${safe(event.summary)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.slug}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function EventDetailsHeroAndOverview({ event }: { event: CampusActivityItem }) {
  const reduceMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <>
      {/* SECTION A — EVENT HERO */}
      <section className="relative flex min-h-[75vh] items-end overflow-hidden bg-[#142438] text-white">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={event.image}
            alt={event.imageAlt}
            className="h-full w-full object-cover opacity-100 saturate-[1.05] contrast-[1.03]"
          />
          <HeroBackdropScrim />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-[1.2px]"
          >
            <Link href="/" className="text-[#F4F0E8]/80 transition-colors hover:text-[#FFEDE3]">
              Home
            </Link>
            <span className="text-[#FFEDE3]" aria-hidden="true">
              /
            </span>
            <Link
              href="/activities"
              className="text-[#F4F0E8]/80 transition-colors hover:text-[#FFEDE3]"
            >
              Activities
            </Link>
            <span className="text-[#FFEDE3]" aria-hidden="true">
              /
            </span>
            <span className="text-[#FFEDE3]">Event Details</span>
          </nav>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            transition={{ duration: MOTION_DURATION.reveal, ease: EASE_OUT }}
            className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12"
          >
            <div className="flex flex-col gap-4 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#FFEDE3]">
                  {event.category}
                </span>
                <span className="rounded-md bg-[#DEF7E8] px-2.5 py-0.5 text-[12px] font-semibold uppercase tracking-[0.8px] text-[#364B41]">
                  {event.status}
                </span>
              </div>

              <h1 className="text-balance text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-white md:text-[56px] md:leading-[62px]">
                {event.title}
              </h1>

              <p className="max-w-2xl text-pretty text-[17px] leading-[28px] text-[#F4F0E8]/90 sm:text-[18px]">
                {event.summary}
              </p>
            </div>

            <div className="flex flex-col gap-2 rounded-md border border-[#38485D] bg-[#223146]/95 p-6 lg:col-span-4">
              <p className="text-[14px] leading-[22px] tabular-nums text-[#F4F0E8]">
                Date &amp; Time: {event.dateLabel} · {event.timeLabel}
              </p>
              <p className="text-[14px] leading-[22px] text-[#F4F0E8]">Venue: {event.venue}</p>
              <p className="text-[14px] leading-[22px] text-[#F4F0E8]">
                Organizer: {event.organizer}
              </p>
              <a
                href="#event-registration"
                className="pressable mt-2 inline-flex w-full items-center justify-center rounded-md bg-[#B98256] px-6 py-3.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                Register for Event
              </a>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => downloadEventIcs(event)}
                  className="pressable inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-2 text-[12.5px] font-medium text-[#F4F0E8] transition-colors hover:border-[#B98256] hover:text-[#E5B88E]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add (.ics)</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="pressable inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-2 text-[12.5px] font-medium text-[#F4F0E8] transition-colors hover:border-[#B98256] hover:text-[#E5B88E]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#DEF7E8]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION B & C — OVERVIEW + SESSION TIMELINE (WARM IVORY) */}
      <section className="bg-[#F4F0E8] py-16 text-[#142438] md:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-6 md:px-12 lg:grid-cols-12 lg:gap-12">
          {/* Event Overview */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              Event Overview
            </span>
            <h2 className="text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]">
              About this gathering
            </h2>
            <p className="text-pretty text-[17px] leading-[28px] text-[#223146]">
              {event.overviewParagraph}
            </p>

            <div className="grid grid-cols-1 gap-6 border-t border-[#E6E2DA] pt-6 sm:grid-cols-2">
              <div>
                <h3 className="text-[16px] leading-6 font-semibold text-[#142438]">
                  Event Objectives
                </h3>
                <p className="mt-1 text-[14px] leading-[22px] text-[#223146]">
                  {event.objectives}
                </p>
              </div>
              <div>
                <h3 className="text-[16px] leading-6 font-semibold text-[#142438]">
                  Participation Requirements
                </h3>
                <p className="mt-1 text-[14px] leading-[22px] text-[#223146]">
                  {event.requirements}
                </p>
              </div>
              <div>
                <h3 className="text-[16px] leading-6 font-semibold text-[#142438]">
                  Speakers &amp; Performers
                </h3>
                <p className="mt-1 text-[14px] leading-[22px] text-[#223146]">{event.speakers}</p>
              </div>
              <div>
                <h3 className="text-[16px] leading-6 font-semibold text-[#142438]">
                  Organizer Contact
                </h3>
                <p className="mt-1 text-[14px] leading-[22px] text-[#223146]">
                  {event.organizer} · {event.contactEmail}
                </p>
              </div>
            </div>
          </div>

          {/* Session Timeline */}
          <aside className="rounded-md border border-[#E6E2DA] bg-white p-7 lg:col-span-5">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#364B41]">
              Program Schedule
            </span>
            <h2 className="mt-1 mb-6 text-[24px] leading-[30px] font-medium text-[#142438]">
              Session Timeline
            </h2>

            <div className="divide-y divide-[#E6E2DA] border-t border-[#E6E2DA]">
              {event.schedule.map((slot) => (
                <div key={`${slot.time}-${slot.title}`} className="flex flex-col gap-1 py-4">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.8px] tabular-nums text-[#83542C]">
                    {slot.time}
                  </span>
                  <h3 className="text-[16px] leading-6 font-semibold text-[#142438]">
                    {slot.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#667085]">{slot.description}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
