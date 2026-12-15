'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Clock3, Megaphone } from 'lucide-react';
import { fadeUp } from '@/features/landing/union-data';

interface RepresentationSectionProps {
  openIssuesCount: number;
  resolvedIssuesCount: number;
}

const ADVOCACY_ROWS = [
  {
    index: '01',
    title: 'Submit an issue',
    description: 'Raise academic, housing, dining, or facility concerns directly to the council.',
    href: '/student/report-issue',
  },
  {
    index: '02',
    title: 'Share feedback and suggestions',
    description: 'Propose policy improvements and campus initiatives for upcoming senate reviews.',
    href: '/register',
  },
  {
    index: '03',
    title: 'Track reported concerns',
    description: 'Follow transparent status updates from intake through university resolution.',
    href: '/services/track-concerns',
  },
  {
    index: '04',
    title: 'Connect with student representatives',
    description: 'Reach your college delegates and union executive office hours.',
    href: '/login',
  },
];

export function RepresentationSection({
  openIssuesCount,
  resolvedIssuesCount,
}: RepresentationSectionProps) {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="representation"
      aria-labelledby="representation-heading"
      className="bg-[#F6F3EC] py-20 text-[#142438] md:py-28"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-12 px-6 md:px-12 lg:grid-cols-12 lg:gap-16"
      >
        {/* Left: Assembly Visual + Live Campus Care Telemetry Card */}
        <div className="order-2 flex flex-col gap-4 lg:order-1 lg:col-span-5">
          <figure className="overflow-hidden rounded-[6px] border border-[#E3DDD0] bg-white p-2 shadow-sm">
            <div className="overflow-hidden rounded-[4px]">
              <img
                src="/images/union/representation-assembly.jpg"
                alt="AMU Student Union council representatives speaking during an assembly"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </figure>

          <div className="rounded-[6px] border border-[#E3DDD0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 border-b border-[#EFEAE0] pb-3">
              <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#0F6B5B]">
                Campus Care Live Accountability
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium tabular-nums text-[#364B41]">
                {resolvedIssuesCount} resolved · {openIssuesCount} active Campus Care cases
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-[4px] bg-[#F6F3EC] p-3">
                <div className="flex items-center gap-1.5 text-[12px] text-[#3B4B5E]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />
                  <span>Resolved Cases</span>
                </div>
                <p className="mt-1 font-display text-[26px] font-medium tabular-nums text-[#0B1726]">
                  {resolvedIssuesCount}
                </p>
              </div>
              <div className="rounded-[4px] bg-[#F6F3EC] p-3">
                <div className="flex items-center gap-1.5 text-[12px] text-[#3B4B5E]">
                  <Clock3 className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                  <span>Active Queue</span>
                </div>
                <p className="mt-1 font-display text-[26px] font-medium tabular-nums text-[#0B1726]">
                  {openIssuesCount}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Representation Heading & Action List */}
        <div className="order-1 flex flex-col gap-6 lg:order-2 lg:col-span-7">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[#0F6B5B]" aria-hidden="true" />
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[0.14em] text-[#0F6B5B]">
              REPRESENTATION &amp; ADVOCACY
            </span>
          </div>

          <h2
            id="representation-heading"
            className="font-display text-balance text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#0B1726] md:text-[44px] md:leading-[1.12]"
          >
            Your voice deserves to be heard.
          </h2>

          <p className="max-w-2xl text-pretty text-[18px] leading-[29px] text-[#223146]">
            From everyday campus challenges to ideas that shape the future, every student deserves
            a platform to be heard.
          </p>

          <div className="divide-y divide-[#E3DDD0] rounded-[6px] border border-[#E3DDD0] bg-white">
            {ADVOCACY_ROWS.map((row) => (
              <Link
                key={row.title}
                href={row.href}
                className="group flex items-center justify-between gap-4 px-5 py-5 transition-colors duration-150 first:rounded-t-[6px] last:rounded-b-[6px] hover:bg-[#FAF8F3]"
              >
                <div className="flex items-start gap-4">
                  <span className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums text-[#83542C]">
                    {row.index}
                  </span>
                  <div>
                    <h3 className="text-[16px] leading-6 font-semibold text-[#0B1726] transition-colors group-hover:text-[#83542C]">
                      {row.title}
                    </h3>
                    <p className="mt-0.5 text-[14px] leading-[22px] text-[#3B4B5E]">
                      {row.description}
                    </p>
                  </div>
                </div>
                <ArrowUpRight
                  className="h-5 w-5 shrink-0 text-[#83542C] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link
              href="/student/report-issue"
              className="pressable inline-flex items-center gap-2 rounded-[4px] bg-[#0B1726] px-7 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.2px] text-white transition-colors duration-150 hover:bg-[#C88A55] hover:text-[#0B1726] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1726]"
            >
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              <span>Report an Issue</span>
            </Link>
            <Link
              href="/services/track-concerns"
              className="text-[14px] font-semibold text-[#0B1726] underline decoration-[#C88A55] underline-offset-4 transition-colors hover:text-[#83542C]"
            >
              View Live Campus Board
            </Link>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
