'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { fadeUp } from '@/features/landing/union-data';

const UPCOMING_LIST = [
  {
    id: 'evt-assembly',
    tag: 'Leadership',
    tagColor: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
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
    tagColor: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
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
    tagColor: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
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
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-16 text-[#0F172A] md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        variants={fadeUp}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex max-w-2xl flex-col gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#2563EB]">
              EVENTS &amp; ACTIVITIES
            </span>
            <h2
              id="activities-heading"
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#0F172A] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              Life beyond the classroom.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/activities"
              className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#2563EB] underline decoration-[#2563EB] underline-offset-4 transition-colors hover:text-[#1D4ED8]"
            >
              <span>All Activities &amp; Calendar</span>
              <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
            </Link>
            <Link
              href="/activities/past"
              className="text-[14px] font-medium text-[#475569] transition-colors hover:text-[#0F172A]"
            >
              Past Highlights
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Featured Event Card (7 cols) */}
          <article className="group flex flex-col gap-5 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm md:p-6 lg:col-span-7">
            <div className="overflow-hidden rounded-lg">
              <img
                src="/images/union/event-festival.jpg"
                alt="Evening student symposium and cultural gathering at the campus amphitheater"
                className="aspect-[16/9] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-[11px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#C2410C]">
                Featured · Cultural &amp; Innovation
              </span>
              <span className="text-[14px] leading-[22px] tabular-nums text-[#475569]">
                Nov 14 · Main Campus Amphitheater
              </span>
            </div>

            <h3 className="font-display text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-[#0F172A] md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
              Nech Sar Student Culture &amp; Ideas Festival
            </h3>

            <p className="max-w-prose text-[16px] leading-[26px] text-[#475569]">
              An evening of student-led talks, acoustic performances, and cross-faculty exhibitions
              celebrating creativity across all AMU campuses.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => toggleRegister('evt-festival')}
                aria-pressed={festivalRegistered}
                className={`pressable inline-flex items-center justify-center gap-2 rounded-md px-6 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.1px] shadow-xs transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
                  festivalRegistered
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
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
                className="icon-nudge inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#2563EB] underline decoration-[#2563EB] underline-offset-4 transition-colors hover:text-[#1D4ED8]"
              >
                <span>Event details</span>
                <ArrowRight className="h-4 w-4 transition-transform" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Upcoming Events List (5 cols) */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {UPCOMING_LIST.map((evt) => {
              const isSaved = registeredIds.includes(evt.id);
              return (
                <article
                  key={evt.id}
                  className="card-lift flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] leading-4 font-semibold uppercase tracking-[0.8px] ${evt.tagColor}`}
                    >
                      {evt.tag}
                    </span>
                    <span className="text-[13px] leading-[20px] tabular-nums text-[#475569]">
                      {evt.meta}
                    </span>
                  </div>
                  <h3 className="text-balance text-[19px] leading-7 font-semibold tracking-[-0.1px] text-[#0F172A]">
                    {evt.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#475569]">{evt.description}</p>
                  <button
                    type="button"
                    onClick={() => toggleRegister(evt.id)}
                    aria-pressed={isSaved}
                    className="icon-nudge-group mt-1 inline-flex w-fit items-center gap-1.5 text-[14px] font-semibold tracking-[0.1px] text-[#2563EB] transition-colors duration-150 hover:text-[#1D4ED8] cursor-pointer"
                  >
                    {isSaved ? (
                      <>
                        <Check className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                        <span className="text-[#0D9488]">{evt.savedCta}</span>
                      </>
                    ) : (
                      <>
                        <span>{evt.cta}</span>
                        <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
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
