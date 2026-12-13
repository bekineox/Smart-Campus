'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  CLUB_CATEGORIES,
  CLUB_DIRECTORY,
  EASE_OUT,
  UPCOMING_EVENTS,
  fadeUp,
} from '@/features/landing/union-data';

const EVENT_CATEGORIES = ['All Events', 'Town Hall', 'Workshop', 'Cultural', 'Sports'] as const;

export function EventsAndClubsSection() {
  const reduceMotion = useReducedMotion();
  const [selectedEventCategory, setSelectedEventCategory] = useState<string>('All Events');
  const [rsvpedEventIds, setRsvpedEventIds] = useState<string[]>([]);

  const [clubSearch, setClubSearch] = useState<string>('');
  const [selectedClubCategory, setSelectedClubCategory] = useState<string>('All Clubs');
  const [interestedClubIds, setInterestedClubIds] = useState<string[]>([]);

  const filteredEvents = useMemo(() => {
    if (selectedEventCategory === 'All Events') return UPCOMING_EVENTS;
    return UPCOMING_EVENTS.filter((evt) => evt.category === selectedEventCategory);
  }, [selectedEventCategory]);

  const filteredClubs = useMemo(() => {
    const q = clubSearch.trim().toLowerCase();
    return CLUB_DIRECTORY.filter((club) => {
      const matchesCat =
        selectedClubCategory === 'All Clubs' || club.category === selectedClubCategory;
      const matchesQuery =
        !q ||
        club.name.toLowerCase().includes(q) ||
        club.description.toLowerCase().includes(q) ||
        club.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [clubSearch, selectedClubCategory]);

  const toggleRsvp = (id: string) => {
    setRsvpedEventIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleClubInterest = (id: string) => {
    setInterestedClubIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div>
      {/* EVENTS & ACTIVITIES */}
      <motion.section
        id="events"
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        variants={fadeUp}
        aria-labelledby="events-heading"
        className="border-b border-[#E4E7E6] px-4 py-14 sm:px-8 sm:py-18"
      >
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-xl">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#0F6B5B]">
              EVENTS &amp; ACTIVITIES
            </span>
            <h2
              id="events-heading"
              className="mt-2 text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-[#0A0F0E] sm:text-[34px]"
            >
              What&apos;s happening on campus this week.
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#52605C]">
              Reserve your spot for Student Union town halls, hack nights, cultural showcases, and
              intramurals.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 rounded-full border border-[#E4E7E6] bg-[#FAFAFA] p-1"
            role="group"
            aria-label="Filter upcoming events by category"
          >
            {EVENT_CATEGORIES.map((category) => {
              const isActive = selectedEventCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedEventCategory(category)}
                  aria-pressed={isActive}
                  className={`pressable rounded-full px-3.5 py-1.5 text-[12px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] ${
                    isActive
                      ? 'bg-[#0A0F0E] font-medium text-white'
                      : 'font-medium text-[#52605C] hover:text-[#0A0F0E]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {filteredEvents.map((event) => {
              const isGoing = rsvpedEventIds.includes(event.id);
              const displayCount = event.rsvpCount + (isGoing ? 1 : 0);
              const fillPct = Math.min(100, Math.round((displayCount / event.capacity) * 100));

              return (
                <motion.article
                  key={event.id}
                  initial={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, transform: 'translateY(8px) scale(0.97)' }
                  }
                  animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
                  exit={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, transform: 'scale(0.96)' }
                  }
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="card-lift flex flex-col justify-between rounded-xl border border-[#E4E7E6] bg-white p-5 hover:border-[#B9C4C0]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#0F6B5B]">
                        {event.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#52605C]">
                        <CalendarDays className="h-3 w-3 text-[#0F6B5B]" aria-hidden="true" />
                        {event.dateLabel}
                      </span>
                    </div>

                    <h3 className="mt-3 text-[16px] leading-snug font-semibold tracking-tight text-[#0A0F0E]">
                      {event.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#52605C]">
                      {event.summary}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3.5 border-t border-[#E4E7E6] pt-4">
                    <div className="space-y-1.5 text-[12px] text-[#52605C]">
                      <div className="flex items-center gap-1.5">
                        <Clock3 className="h-3.5 w-3.5 text-[#667570]" aria-hidden="true" />
                        <span className="tabular-nums">{event.timeLabel}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#667570]" aria-hidden="true" />
                        <span className="truncate">{event.venue}</span>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums">
                        <span className="text-[#0A0F0E]">
                          {displayCount}/{event.capacity} RSVPs
                        </span>
                        <span className="text-[#667570]">{fillPct}%</span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-[#ECEFEF]">
                        <div
                          className="h-full origin-left rounded-full bg-[#0F6B5B] transition-transform duration-300 ease-[var(--ease-out)]"
                          style={{ transform: `scaleX(${fillPct / 100})` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleRsvp(event.id)}
                      aria-pressed={isGoing}
                      className={`pressable inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-[12.5px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                        isGoing
                          ? 'border border-[#0F6B5B]/30 bg-[#EDF8F4] text-[#0F6B5B]'
                          : 'bg-[#0A0F0E] text-white hover:bg-[#0F6B5B]'
                      }`}
                    >
                      {isGoing ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>RSVP Saved</span>
                        </>
                      ) : (
                        <span>RSVP to Event</span>
                      )}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      </motion.section>

      {/* CLUBS & SOCIETIES DIRECTORY */}
      <motion.section
        id="clubs"
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        variants={fadeUp}
        aria-labelledby="clubs-heading"
        className="border-b border-[#E4E7E6] bg-[#FAFAFA]/50 px-4 py-14 sm:px-8 sm:py-18"
      >
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#0F6B5B]">
              CLUBS &amp; SOCIETIES
            </span>
            <h2
              id="clubs-heading"
              className="mt-2 text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-[#0A0F0E] sm:text-[34px]"
            >
              Find your community on campus.
            </h2>
          </div>
          <Link
            href="/register"
            className="pressable inline-flex items-center gap-1.5 self-start rounded-full border border-[#E4E7E6] bg-white px-4 py-2 text-[12.5px] font-medium text-[#0A0F0E] hover:border-[#0F6B5B] md:self-auto"
          >
            <span>Register a new club with Student Portal</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />
          </Link>
        </div>

        {/* Sleek Architectural Search & Filter Toolbar */}
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[#E4E7E6] bg-white p-3.5 sm:p-4">
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667570]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={clubSearch}
              onChange={(e) => setClubSearch(e.target.value)}
              aria-label="Search student clubs and societies"
              placeholder="Search student clubs, robotics, debate, sustainability, sports..."
              className="h-10 w-full rounded-lg border border-[#E4E7E6] bg-[#FAFAFA] pr-10 pl-10 text-[13.5px] text-[#0A0F0E] placeholder:text-[#667570] transition-colors focus-visible:border-[#0F6B5B] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]/20"
            />
            {clubSearch && (
              <button
                type="button"
                onClick={() => setClubSearch('')}
                aria-label="Clear club search"
                className="pressable absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#52605C] hover:bg-[#F2F5F4] hover:text-[#0A0F0E] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-nowrap"
              role="group"
              aria-label="Filter clubs by category"
            >
              {CLUB_CATEGORIES.map((category) => {
                const isActive = selectedClubCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedClubCategory(category)}
                    aria-pressed={isActive}
                    className={`pressable rounded-full px-3 py-1 text-[12px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] ${
                      isActive
                        ? 'bg-[#0A0F0E] font-medium text-white'
                        : 'border border-[#E4E7E6] bg-white font-medium text-[#52605C] hover:border-[#B9C4C0] hover:text-[#0A0F0E]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <span className="font-mono text-[11px] tabular-nums text-[#667570]">
              {filteredClubs.length} / {CLUB_DIRECTORY.length} orgs
            </span>
          </div>
        </div>

        {filteredClubs.length === 0 ? (
          <div
            role="status"
            className="rounded-xl border border-[#E4E7E6] bg-white p-12 text-center"
          >
            <Users className="mx-auto h-8 w-8 text-[#9AA6A2]" aria-hidden="true" />
            <h3 className="mt-3 text-[16px] font-semibold text-[#0A0F0E]">
              No matching clubs found
            </h3>
            <p className="mt-1 text-[13.5px] text-[#52605C]">
              Try another keyword or clear your category filter to browse all student societies.
            </p>
            <button
              type="button"
              onClick={() => {
                setClubSearch('');
                setSelectedClubCategory('All Clubs');
              }}
              className="pressable mt-4 rounded-full bg-[#0A0F0E] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#0F6B5B] cursor-pointer"
            >
              Reset club filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {filteredClubs.map((club) => {
                const isInterested = interestedClubIds.includes(club.id);
                return (
                  <motion.article
                    key={club.id}
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: 'translateY(8px) scale(0.97)' }
                    }
                    animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: 'scale(0.96)' }
                    }
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="card-lift flex flex-col justify-between rounded-xl border border-[#E4E7E6] bg-white p-5 hover:border-[#B9C4C0]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-[#667570]">
                          {club.category}
                        </span>
                        <span className="rounded-full border border-[#C6E5DC] bg-[#EDF8F4] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#0F6B5B]">
                          {club.status}
                        </span>
                      </div>

                      <h3 className="mt-3 text-[16.5px] font-semibold tracking-tight text-[#0A0F0E]">
                        {club.name}
                      </h3>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#52605C]">
                        {club.description}
                      </p>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-[#E4E7E6] pt-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#52605C]">
                        <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-[#0A0F0E]">
                          <Users className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />
                          {club.membersCount + (isInterested ? 1 : 0)} members
                        </span>
                        <span className="text-[11.5px]">
                          {club.schedule} · {club.location}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleClubInterest(club.id)}
                        aria-pressed={isInterested}
                        className={`pressable inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-[12.5px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                          isInterested
                            ? 'border border-[#0F6B5B]/30 bg-[#EDF8F4] text-[#0F6B5B]'
                            : 'border border-[#E4E7E6] bg-[#FAFAFA] text-[#0A0F0E] hover:border-[#0A0F0E] hover:bg-white'
                        }`}
                      >
                        {isInterested ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Joined Interest List</span>
                          </>
                        ) : (
                          <span>Request to Join Club</span>
                        )}
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.section>
    </div>
  );
}
