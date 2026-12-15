'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { fadeUp } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const OPPORTUNITY_ROWS = [
  {
    index: '01',
    title: 'Scholarships',
    badge: 'Funding',
    description: 'Merit fellowships, research stipends, and international exchange grants.',
  },
  {
    index: '02',
    title: 'Internships',
    badge: 'Career',
    description: 'Summer placements with engineering firms, NGOs, and regional institutions.',
  },
  {
    index: '03',
    title: 'Competitions',
    badge: 'Innovation',
    description: 'National debate tournaments, design challenges, and innovation prizes.',
  },
  {
    index: '04',
    title: 'Volunteering',
    badge: 'Impact',
    description: 'Campus orientation leadership, literacy tutoring, and community initiatives.',
  },
  {
    index: '05',
    title: 'Training and development',
    badge: 'Leadership',
    description: 'Workshops on civic leadership, public speaking, and career readiness.',
  },
];

const DEFAULT_CTA_BLOCK = {
  headline: 'The university is ours to shape.',
  subheadline: 'Connect, participate and make your voice count.',
  ctaLabel: 'Join the Union',
  ctaHref: '/register',
  secondaryCtaLabel: 'Sign in to Portal',
  secondaryCtaHref: '/login',
};

export function OpportunitiesAndCtaSection() {
  const reduceMotion = useReducedMotion();
  const ctaBlock = useUnionBlock('home', 'cta', DEFAULT_CTA_BLOCK);

  return (
    <>
      {/* Pathways & Opportunities */}
      <section
        id="opportunities"
        aria-labelledby="opportunities-heading"
        className="bg-white py-20 text-[#142438] md:py-28"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-12 px-6 md:px-12 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-4 lg:sticky lg:top-28 lg:col-span-4">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#C88A55]" aria-hidden="true" />
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[0.14em] text-[#83542C]">
                OPPORTUNITIES
              </span>
            </div>
            <h2
              id="opportunities-heading"
              className="font-display text-balance text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-[#0B1726] md:text-[44px] md:leading-[1.12]"
            >
              Make your next move.
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-[#3B4B5E]">
              Curated pathways connecting AMU students to funding, practical experience, and
              leadership growth.
            </p>
            <div className="pt-2">
              <Link
                href="/services/scholarships-internships"
                className="icon-nudge-group pressable inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#0B1726] px-6 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.2px] text-[#0B1726] transition-colors duration-150 hover:bg-[#0B1726] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1726]"
              >
                <span>Explore Opportunities</span>
                <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="divide-y divide-[#E6E2DA] rounded-[6px] border border-[#E6E2DA] bg-[#FAF8F3] lg:col-span-8">
            {OPPORTUNITY_ROWS.map((item) => (
              <Link
                key={item.title}
                href="/services/scholarships-internships"
                className="icon-nudge-group group flex items-center justify-between gap-4 px-6 py-6 transition-colors duration-150 first:rounded-t-[6px] last:rounded-b-[6px] hover:bg-white"
              >
                <div className="flex items-start gap-4">
                  <span className="mt-1 font-mono text-[12px] font-semibold tabular-nums text-[#83542C]">
                    {item.index}
                  </span>
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-[19px] leading-7 font-semibold tracking-[-0.01em] text-[#0B1726] transition-colors duration-150 group-hover:text-[#83542C]">
                        {item.title}
                      </h3>
                      <span className="rounded-[4px] border border-[#E3DDD0] bg-white px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#526071]">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-[14px] leading-[22px] text-[#3B4B5E]">{item.description}</p>
                  </div>
                </div>
                <ArrowRight
                  className="icon-nudge h-5 w-5 shrink-0 text-[#C88A55]"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Final Call to Action */}
      <section
        id="join"
        aria-labelledby="join-heading"
        className="border-t border-white/10 bg-[#0B1726] py-24 text-white md:py-32"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="mx-auto max-w-5xl px-6 md:px-12"
        >
          <div className="flex flex-col items-center gap-6 rounded-[8px] border border-white/15 bg-[#122236] px-6 py-14 text-center md:px-14 md:py-16">
            <span className="h-px w-12 bg-[#C88A55]" aria-hidden="true" />
            <h2
              id="join-heading"
              className="font-display text-balance text-[32px] leading-[1.14] font-medium tracking-[-0.02em] text-white md:text-[48px] md:leading-[1.1]"
            >
              {ctaBlock.headline}
            </h2>
            <p className="max-w-xl text-pretty text-[17px] leading-[28px] text-[#F4F0E8]/85 md:text-[18px]">
              {ctaBlock.subheadline}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                href={ctaBlock.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-[4px] bg-[#C88A55] px-10 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.2px] text-[#0B1726] transition-colors duration-150 hover:bg-[#D99B66] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C88A55]"
              >
                {ctaBlock.ctaLabel}
              </Link>
              <Link
                href={ctaBlock.secondaryCtaHref}
                className="pressable inline-flex items-center justify-center rounded-[4px] border border-white/25 bg-white/5 px-8 py-3.5 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#F4F0E8] transition-colors duration-150 hover:border-[#C88A55] hover:text-white"
              >
                {ctaBlock.secondaryCtaLabel}
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </>
  );
}
