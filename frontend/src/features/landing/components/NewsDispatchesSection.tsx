'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { fadeUp, type PublicAdvisoryItem } from '@/features/landing/union-data';

interface NewsDispatchesSectionProps {
  advisories: PublicAdvisoryItem[];
}

const DEFAULT_STORIES = [
  {
    id: 'story-1',
    tag: 'Official Notice',
    tagStyle: 'bg-[#EAF4EE] text-[#0F6B5B]',
    date: 'Dec 06, 2026',
    title: 'Call for Applications: Student Club Annual Grant Cycle',
    summary:
      'Registered student societies may submit activity proposals for spring semester funding.',
  },
  {
    id: 'story-2',
    tag: 'Union Update',
    tagStyle: 'bg-[#F4F0E8] text-[#83542C]',
    date: 'Nov 29, 2026',
    title: 'Campus Dining & Cafeteria Quality Review Summary Published',
    summary:
      "Read the Welfare Committee's inspection findings and scheduled menu improvements.",
  },
  {
    id: 'story-3',
    tag: 'Student Story',
    tagStyle: 'bg-[#EAF4EE] text-[#0F6B5B]',
    date: 'Nov 18, 2026',
    title: 'Inside the AMU Makerspace: How Hydrology Students Built Low-Cost River Sensors',
    summary:
      'A student-led engineering collective partners with local communities around Lake Chamo.',
  },
];

function formatDateShort(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export function NewsDispatchesSection({ advisories }: NewsDispatchesSectionProps) {
  const reduceMotion = useReducedMotion();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const stories =
    advisories.length > 0
      ? advisories.slice(0, 3).map((adv) => ({
          id: adv.id,
          tag:
            adv.severity === 'EMERGENCY'
              ? 'Urgent Notice'
              : adv.severity === 'MAINTENANCE'
                ? 'Campus Advisory'
                : 'Union Update',
          tagStyle:
            adv.severity === 'INFO'
              ? 'bg-[#EAF4EE] text-[#0F6B5B]'
              : 'bg-[#FEF3C7] text-[#92400E]',
          date: formatDateShort(adv.createdAt),
          title: adv.title,
          summary: adv.message,
        }))
      : DEFAULT_STORIES;

  return (
    <section
      id="news"
      aria-labelledby="news-heading"
      className="bg-[#F6F3EC] py-20 text-[#142438] md:py-28"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        variants={fadeUp}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <div className="flex flex-col justify-between gap-6 border-b border-[#E3DDD0] pb-8 md:flex-row md:items-end">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#C88A55]" aria-hidden="true" />
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[0.14em] text-[#83542C]">
                THE DISPATCH
              </span>
            </div>
            <h2
              id="news-heading"
              className="font-display text-balance text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#0B1726] md:text-[44px] md:leading-[1.12]"
            >
              What&apos;s happening around us.
            </h2>
          </div>
          <Link
            href="/news"
            className="inline-flex items-center gap-1.5 text-[14px] leading-5 font-semibold tracking-[0.2px] text-[#0B1726] underline decoration-[#C88A55] underline-offset-4 transition-colors duration-150 hover:text-[#83542C]"
          >
            <span>Read All Dispatches</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Featured Announcement Card (6 cols) */}
          <article className="group flex flex-col overflow-hidden rounded-[6px] border border-[#E3DDD0] bg-white lg:col-span-6">
            <div className="overflow-hidden">
              <img
                src="/images/union/news-library.jpg"
                alt="Arba Minch University student center plaza in morning light"
                className="aspect-[16/9] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 p-6 md:p-7">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="rounded-[4px] bg-[#F4F0E8] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#83542C]">
                    Featured Announcement
                  </span>
                  <span className="text-[13.5px] font-medium tabular-nums text-[#526071]">
                    Dec 10, 2026
                  </span>
                </div>

                <h3 className="font-display text-[24px] leading-[30px] font-medium tracking-[-0.015em] text-[#0B1726] md:text-[30px] md:leading-[36px]">
                  Extended 24-Hour Library Access Approved for Final Examination Weeks
                </h3>

                <p className="text-pretty text-[15.5px] leading-[25px] text-[#3B4B5E]">
                  Following joint consultations between the Student Union Academic Committee and
                  university leadership, main and engineering reading halls will remain open around
                  the clock with shuttle support.
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href="/news/extended-24-hour-library-access"
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B1726] underline decoration-[#C88A55] underline-offset-4 transition-colors hover:text-[#83542C]"
                >
                  Read full dispatch →
                </Link>
              </div>
            </div>
          </article>

          {/* Editorial Stories & Live Advisories (6 cols) */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            {stories.map((story) => {
              const isExpanded = expandedId === story.id;
              return (
                <article
                  key={story.id}
                  className="flex flex-col gap-2 rounded-[6px] border border-[#E3DDD0] bg-white p-5 transition-colors duration-150 hover:border-[#C88A55]"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={`rounded-[4px] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${story.tagStyle}`}
                    >
                      {story.tag}
                    </span>
                    <span className="text-[13px] font-medium tabular-nums text-[#526071]">
                      {story.date}
                    </span>
                  </div>
                  <h3 className="font-display text-[22px] leading-[28px] font-medium tracking-[-0.01em] text-[#0B1726]">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : story.id)}
                      aria-expanded={isExpanded}
                      className="flex w-full items-start justify-between gap-3 text-left transition-colors duration-150 hover:text-[#83542C] cursor-pointer"
                    >
                      <span>{story.title}</span>
                      <ChevronDown
                        className={`mt-1.5 h-4 w-4 shrink-0 text-[#83542C] transition-transform duration-150 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#3B4B5E]">{story.summary}</p>
                  {isExpanded && (
                    <p className="mt-2 rounded-[4px] border-l-2 border-[#C88A55] bg-[#FAF8F3] px-3.5 py-2.5 text-[13px] leading-5 text-[#364B41]">
                      Published by AMU Student Union Council · Full guidelines and application links
                      are available inside the Student Portal.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
