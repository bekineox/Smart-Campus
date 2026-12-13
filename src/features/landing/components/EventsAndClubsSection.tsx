'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CLUB_CATEGORIES,
  CLUB_DIRECTORY,
  UPCOMING_EVENTS,
  fadeUp,
} from '@/features/landing/union-data';

const EVENT_CATEGORIES = ['All Events', 'Town Hall', 'Workshop', 'Cultural', 'Sports'] as const;

export function EventsAndClubsSection() {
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
    <div className="space-y-12 py-4">
      {/* EVENTS & ACTIVITIES */}
      <motion.section
        id="events"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        aria-labelledby="events-heading"
        className="w-full rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card sm:p-8"
      >
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
              EVENTS &amp; ACTIVITIES
            </span>
            <h2
              id="events-heading"
              className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
            >
              What&apos;s happening on campus this week.
            </h2>
            <p className="mt-1 text-[14px] text-[#3E5C50]">
              Reserve your spot for Student Union town halls, hack nights, cultural showcases, and
              intramurals.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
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
                  className={`rounded-full px-3.5 py-1.5 text-[11.5px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                    isActive
                      ? 'bg-[#0F6B5B] font-semibold text-white shadow-xs'
                      : 'bg-[#EAF4EE] font-medium text-[#235347] hover:bg-[#DAF1DE]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {filteredEvents.map((event) => {
            const isGoing = rsvpedEventIds.includes(event.id);
            const displayCount = event.rsvpCount + (isGoing ? 1 : 0);
            const fillPct = Math.min(100, Math.round((displayCount / event.capacity) * 100));

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-4 transition-all hover:border-[#8EB69B] hover:bg-white hover:shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#DAF1DE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0F3D36]">
                      {event.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F6B5B]">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {event.dateLabel}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-[16px] leading-snug font-semibold text-[#051F20]">
                    {event.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#3E5C50]">
                    {event.summary}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-[#D7E7DE] pt-3">
                  <div className="space-y-1 text-[11.5px] text-[#3E5C50]">
                    <div className="flex items-center gap-1.5">
                      <Clock3 className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />
                      <span>{event.timeLabel}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />
                      <span className="truncate">{event.venue}</span>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[#235347]">
                        {displayCount} / {event.capacity} RSVPs
                      </span>
                      <span className="text-[#3E5C50]">{fillPct}% full</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#D7E7DE]">
                      <div
                        className="h-full rounded-full bg-[#0F6B5B] transition-all duration-300"
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleRsvp(event.id)}
                    aria-pressed={isGoing}
                    className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                      isGoing
                        ? 'bg-[#DAF1DE] text-[#0F3D36] ring-1 ring-[#8EB69B]'
                        : 'bg-[#0F6B5B] text-white hover:bg-[#0F3D36]'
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
              </article>
            );
          })}
        </div>
      </motion.section>

      {/* CLUBS & SOCIETIES DIRECTORY */}
      <motion.section
        id="clubs"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        aria-labelledby="clubs-heading"
        className="w-full py-4"
      >
        <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
              CLUBS &amp; SOCIETIES
            </span>
            <h2
              id="clubs-heading"
              className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
            >
              Find your community on campus.
            </h2>
          </div>
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#D7E7DE] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#0F6B5B] shadow-2xs transition-colors hover:bg-[#EAF4EE] md:self-auto"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register a new club with Student Portal</span>
          </Link>
        </div>

        {/* Search & Category Filter */}
        <div className="mb-6 w-full space-y-3 rounded-xl border border-[#D7E7DE] bg-white p-4 shadow-card">
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3E5C50]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={clubSearch}
              onChange={(e) => setClubSearch(e.target.value)}
              aria-label="Search student clubs and societies"
              placeholder="Search student clubs, robotics, debate, sustainability, sports..."
              className="h-11 w-full rounded-lg border border-[#D7E7DE] bg-[#F5F9F7] pl-10 pr-4 text-[14px] text-[#051F20] placeholder:text-[#3E5C50] shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
            />
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 text-nowrap"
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
                  className={`rounded-full px-3.5 py-1.5 text-[11.5px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                    isActive
                      ? 'bg-[#0F6B5B] font-semibold text-white shadow-xs'
                      : 'bg-[#EAF4EE] font-medium text-[#235347] hover:bg-[#DAF1DE]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredClubs.map((club) => {
            const isInterested = interestedClubIds.includes(club.id);
            return (
              <article
                key={club.id}
                className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#EAF4EE] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#235347]">
                      {club.category}
                    </span>
                    <span className="rounded-full bg-[#CFF5EA] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0F3D36]">
                      {club.status}
                    </span>
                  </div>

                  <h3 className="mt-3 text-[17px] font-semibold text-[#051F20]">{club.name}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#3E5C50]">
                    {club.description}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-[#D7E7DE] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#3E5C50]">
                    <span className="inline-flex items-center gap-1 font-medium text-[#051F20]">
                      <Users className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />
                      {club.membersCount + (isInterested ? 1 : 0)} members
                    </span>
                    <span>
                      {club.schedule} · {club.location}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleClubInterest(club.id)}
                    aria-pressed={isInterested}
                    className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                      isInterested
                        ? 'bg-[#DAF1DE] text-[#0F3D36] ring-1 ring-[#8EB69B]'
                        : 'border border-[#D7E7DE] bg-[#F5F9F7] text-[#051F20] hover:bg-[#EAF4EE]'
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
              </article>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
