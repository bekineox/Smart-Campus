'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CalendarDays, Check, MapPin } from 'lucide-react';
import { fadeUp } from '@/features/landing/union-data';

const UPCOMING_LIST = [
  {
    id: 'evt-assembly',
    tag: 'Leadership',
    tagBg: 'bg-[#F4F0E8] text-[#83542C]',
    meta: 'Nov 20 · Senate Hall',
    title: 'Annual Student Assembly & Town Hall',
    description:
      'Open floor with executive delegates on semester priorities and campus welfare.',
    cta: 'Reserve Seat',
    savedCta: 'Seat Reserved',
  },
  {
    id: 'evt-hackathon',
    tag: 'Technology',
    tagBg: 'bg-[#EAF4EE] text-[#0F6B5B]',
    meta: 'Nov 28 · Engineering Block',
    title: 'Water & Climate Hackathon',
    description:
      '48-hour interdisciplinary build sprint focused on Rift Valley sustainability.',
    cta: 'Register Team',
    savedCta: 'Team Registered',
  },
  {
    id: 'evt-athletics',
    tag: 'Sports',
    tagBg: 'bg-[#F4F0E8] text-[#83542C]',
    meta: 'Dec 05 · Main Stadium',
    title: 'Inter-College Athletics Cup',
    description:
      'Track, football, and volleyball finals uniting all six university campuses.',
    cta: 'View Schedule',
    savedCta: 'Schedule Saved',
  },
] as const;

export function EventsActivitiesSection() {
  const reduceMotion = useReducedMotion();
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);

  const toggleRegister = (id: string) => {
    setRegisteredIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const festivalRegistered = registeredIds.includes('evt-festival');

  return (
    <section
      id="activities"
      aria-labelledby="activities-heading"
      className="bg-white py-20 text-[#142438] md:py-28"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        variants={fadeUp}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <div className="mb-12 flex flex-col justify-between gap-6 border-b border-[#ECE8DF] pb-8 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#C88A55]" aria-hidden="true" />
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[0.14em] text-[#83542C]">
                EVENTS &amp; ACTIVITIES
              </span>
            </div>
            <h2
              id="activities-heading"
              className="font-display text-balance text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#0B1726] md:text-[44px] md:leading-[1.12]"
            >
              Life beyond the classroom.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/activities"
              className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B1726] underline decoration-[#C88A55] underline-offset-4 transition-colors hover:text-[#83542C]"
            >
              <span>All Activities &amp; Calendar</span>
              <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
            </Link>
            <Link
              href="/activities/past"
              className="text-[14px] font-medium text-[#526071] transition-colors hover:text-[#0B1726]"
            >
              Past Highlights
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Featured Event Card (7 cols) */}
          <article className="group flex flex-col overflow-hidden rounded-[6px] border border-[#E6E2DA] bg-[#FAF8F3] lg:col-span-7">
            <div className="relative overflow-hidden">
              <img
                src="/images/union/event-festival.jpg"
                alt="Evening student symposium and cultural gathering at the campus amphitheater"
                className="aspect-[16/9] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
              <span className="absolute top-4 left-4 rounded-[4px] bg-[#0B1726]/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FFEDE3] backdrop-blur-sm">
                Featured Event
              </span>
            </div>

            <div className="flex flex-col gap-5 p-6 md:p-8">
              <div className="flex flex-wrap items-center gap-4 text-[13px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F6B5B]">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  Nov 14 · Cultural &amp; Innovation
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#526071]">
                  <MapPin className="h-4 w-4 text-[#C88A55]" aria-hidden="true" />
                  Main Campus Amphitheater
                </span>
              </div>

              <h3 className="font-display text-[26px] leading-[32px] font-medium tracking-[-0.01em] text-[#0B1726] md:text-[32px] md:leading-[38px]">
                Nech Sar Student Culture &amp; Ideas Festival
              </h3>

              <p className="max-w-prose text-[15.5px] leading-[26px] text-[#3B4B5E]">
                An evening of student-led talks, acoustic performances, and cross-faculty
                exhibitions celebrating creativity across all AMU campuses.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => toggleRegister('evt-festival')}
                  aria-pressed={festivalRegistered}
                  className={`pressable inline-flex items-center justify-center gap-2 rounded-[4px] px-6 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.2px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1726] ${
                    festivalRegistered
                      ? 'bg-[#0F6B5B] text-white'
                      : 'bg-[#0B1726] text-white hover:bg-[#C88A55] hover:text-[#0B1726]'
                  }`}
                >
                  {festivalRegistered ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Registered for Festival</span>
                    </>
                  ) : (
                    <span>Register for Festival</span>
                  )}
                </button>
                <Link
                  href="/activities/nech-sar-culture-ideas-festival"
                  className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B1726] underline decoration-[#C88A55] underline-offset-4 transition-colors hover:text-[#83542C]"
                >
                  <span>Event details</span>
                  <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>

          {/* Upcoming Events Stack (5 cols) */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {UPCOMING_LIST.map((evt) => {
              const isSaved = registeredIds.includes(evt.id);
              return (
                <article
                  key={evt.id}
                  className="flex flex-col gap-2.5 rounded-[6px] border border-[#E6E2DA] bg-white p-5 transition-colors duration-150 hover:border-[#C88A55]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-[4px] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${evt.tagBg}`}
                    >
                      {evt.tag}
                    </span>
                    <span className="text-[13px] font-medium tabular-nums text-[#526071]">
                      {evt.meta}
                    </span>
                  </div>
                  <h3 className="text-balance text-[19px] leading-7 font-semibold tracking-[-0.01em] text-[#0B1726]">
                    {evt.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#3B4B5E]">{evt.description}</p>
                  <button
                    type="button"
                    onClick={() => toggleRegister(evt.id)}
                    aria-pressed={isSaved}
                    className="icon-nudge-group mt-1 inline-flex w-fit items-center gap-1.5 text-[13.5px] font-semibold tracking-[0.2px] text-[#0B1726] transition-colors duration-150 hover:text-[#83542C] cursor-pointer"
                  >
                    {isSaved ? (
                      <>
                        <Check className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />
                        <span className="text-[#0F6B5B]">{evt.savedCta}</span>
                      </>
                    ) : (
                      <>
                        <span>{evt.cta}</span>
                        <ArrowRight className="icon-nudge h-4 w-4 text-[#C88A55]" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
