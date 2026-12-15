'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp, type PublicAdvisoryItem } from '@/features/landing/union-data';

interface NewsDispatchesSectionProps {
  advisories: PublicAdvisoryItem[];
}

const DEFAULT_STORIES = [
  {
    id: 'story-1',
    tag: 'Official Notice',
    tagStyle: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
    date: 'Dec 06, 2026',
    title: 'Call for Applications: Student Club Annual Grant Cycle',
    summary:
      'Registered student societies may submit activity proposals for spring semester funding.',
  },
  {
    id: 'story-2',
    tag: 'Union Update',
    tagStyle: 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]',
    date: 'Nov 29, 2026',
    title: 'Campus Dining & Cafeteria Quality Review Summary Published',
    summary:
      "Read the Welfare Committee's inspection findings and scheduled menu improvements.",
  },
  {
    id: 'story-3',
    tag: 'Student Story',
    tagStyle: 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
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
              ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
              : 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]',
          date: formatDateShort(adv.createdAt),
          title: adv.title,
          summary: adv.message,
        }))
      : DEFAULT_STORIES;

  return (
    <section
      id="news"
      aria-labelledby="news-heading"
      className="border-b border-[#E2E8F0] bg-white py-16 text-[#0F172A] md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        variants={fadeUp}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <div className="flex flex-col justify-between gap-6 border-b border-[#E2E8F0] pb-8 md:flex-row md:items-end">
          <div className="flex flex-col gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#2563EB]">
              THE DISPATCH
            </span>
            <h2
              id="news-heading"
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#0F172A] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              What&apos;s happening around us.
            </h2>
          </div>
          <Link
            href="/news"
            className="text-[14px] leading-5 font-semibold tracking-[0.1px] text-[#2563EB] underline decoration-[#2563EB] underline-offset-4 transition-colors duration-150 hover:text-[#1D4ED8]"
          >
            Read All Dispatches
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Featured Announcement Card (6 cols) */}
          <article className="group flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 shadow-sm md:p-6 lg:col-span-6">
            <div className="overflow-hidden rounded-lg">
              <img
                src="/images/union/news-library.jpg"
                alt="Arba Minch University student center plaza in morning light"
                className="aspect-[16/9] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#C2410C]">
                Featured Announcement
              </span>
              <span className="text-[14px] leading-[22px] tabular-nums text-[#475569]">
                Dec 10, 2026
              </span>
            </div>

            <h3 className="font-display text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-[#0F172A] md:text-[32px] md:leading-[38px] md:tracking-[-0.25px]">
              Extended 24-Hour Library Access Approved for Final Examination Weeks
            </h3>

            <p className="text-pretty text-[16px] leading-[26px] text-[#475569]">
              Following joint consultations between the Student Union Academic Committee and
              university leadership, main and engineering reading halls will remain open around the
              clock with shuttle support.
            </p>
            <div>
              <Link
                href="/news/extended-24-hour-library-access"
                className="text-[14px] font-semibold text-[#2563EB] underline decoration-[#2563EB] underline-offset-4 transition-colors hover:text-[#1D4ED8]"
              >
                Read full dispatch →
              </Link>
            </div>
          </article>

          {/* Editorial Stories & Official Notices (6 cols) */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            {stories.map((story) => {
              const isExpanded = expandedId === story.id;
              return (
                <article
                  key={story.id}
                  className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 transition-colors duration-150 hover:border-[#2563EB]/40 hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] leading-4 font-semibold uppercase tracking-[0.8px] ${story.tagStyle}`}
                    >
                      {story.tag}
                    </span>
                    <span className="text-[13px] leading-[20px] tabular-nums text-[#475569]">
                      {story.date}
                    </span>
                  </div>
                  <h3 className="font-display text-[22px] leading-[28px] font-medium tracking-[-0.15px] text-[#0F172A]">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : story.id)}
                      className="text-left transition-colors duration-150 hover:text-[#2563EB] cursor-pointer"
                    >
                      {story.title}
                    </button>
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#475569]">{story.summary}</p>
                  {isExpanded && (
                    <p className="mt-2 rounded-md border-l-4 border-[#0D9488] bg-white px-3.5 py-2.5 text-[13px] leading-5 text-[#0F766E] shadow-xs">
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
