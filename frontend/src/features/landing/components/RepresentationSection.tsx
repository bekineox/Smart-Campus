'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Megaphone } from 'lucide-react';
import { fadeUp } from '@/features/landing/union-data';

interface RepresentationSectionProps {
  openIssuesCount: number;
  resolvedIssuesCount: number;
}

const ADVOCACY_ROWS = [
  {
    title: 'Submit an issue',
    description: 'Raise academic, housing, dining, or facility concerns directly to the council.',
    href: '/student/report-issue',
  },
  {
    title: 'Share feedback and suggestions',
    description: 'Propose policy improvements and campus initiatives for upcoming senate reviews.',
    href: '/register',
  },
  {
    title: 'Track reported concerns',
    description: 'Follow transparent status updates from intake through university resolution.',
    href: '/services/track-concerns',
  },
  {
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
      className="border-b border-[#E2E8F0] bg-white py-16 text-[#0F172A] md:py-24"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 md:px-12 lg:grid-cols-12 lg:gap-12"
      >
        <div className="order-2 lg:order-1 lg:col-span-6">
          <figure className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 shadow-sm">
            <img
              src="/images/union/representation-assembly.jpg"
              alt="AMU Student Union council representatives speaking during an assembly"
              className="aspect-[4/3] w-full rounded-lg object-cover"
            />
          </figure>
        </div>

        <div className="order-1 flex flex-col gap-6 lg:order-2 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#2563EB]">
              REPRESENTATION &amp; ADVOCACY
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-[11.5px] font-semibold tabular-nums text-[#C2410C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" aria-hidden="true" />
              {resolvedIssuesCount} resolved · {openIssuesCount} active Campus Care cases
            </span>
          </div>

          <h2
            id="representation-heading"
            className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#0F172A] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
          >
            Your voice deserves to be heard.
          </h2>

          <p className="text-pretty text-[18px] leading-[28px] text-[#475569]">
            From everyday campus challenges to ideas that shape the future, every student deserves
            a platform to be heard.
          </p>

          <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            {ADVOCACY_ROWS.map((row) => (
              <Link
                key={row.title}
                href={row.href}
                className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors duration-150 first:rounded-t-xl last:rounded-b-xl hover:bg-white"
              >
                <div>
                  <h3 className="text-[16px] leading-6 font-semibold text-[#0F172A] transition-colors group-hover:text-[#2563EB]">
                    {row.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#475569]">{row.description}</p>
                </div>
                <ArrowUpRight
                  className="h-5 w-5 shrink-0 text-[#2563EB] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>

          <div className="pt-1">
            <Link
              href="/student/report-issue"
              className="pressable inline-flex items-center gap-2 rounded-md bg-[#0D9488] px-7 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.1px] text-white shadow-sm transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
            >
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              <span>Report an Issue</span>
            </Link>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
