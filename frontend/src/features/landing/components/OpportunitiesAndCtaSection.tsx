'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { fadeUp } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const OPPORTUNITY_ROWS = [
  {
    title: 'Scholarships',
    description: 'Merit fellowships, research stipends, and international exchange grants.',
  },
  {
    title: 'Internships',
    description: 'Summer placements with engineering firms, NGOs, and regional institutions.',
  },
  {
    title: 'Competitions',
    description: 'National debate tournaments, design challenges, and innovation prizes.',
  },
  {
    title: 'Volunteering',
    description: 'Campus orientation leadership, literacy tutoring, and community initiatives.',
  },
  {
    title: 'Training and development',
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
      {/* 10. Opportunities Section (Crisp Slate White) */}
      <section
        id="opportunities"
        aria-labelledby="opportunities-heading"
        className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-16 text-[#0F172A] md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-6 md:px-12 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-4 lg:col-span-4">
            <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#2563EB]">
              OPPORTUNITIES
            </span>
            <h2
              id="opportunities-heading"
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#0F172A] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
            >
              Make your next move.
            </h2>
            <p className="text-pretty text-[16px] leading-[26px] text-[#475569]">
              Curated pathways connecting AMU students to funding, practical experience, and
              leadership growth.
            </p>
            <div className="pt-2">
              <Link
                href="/services/scholarships-internships"
                className="pressable inline-flex items-center justify-center rounded-md border border-[#E2E8F0] bg-white px-6 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.1px] text-[#0F172A] shadow-xs transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                Explore Opportunities
              </Link>
            </div>
          </div>

          <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white shadow-sm lg:col-span-8">
            {OPPORTUNITY_ROWS.map((item) => (
              <Link
                key={item.title}
                href="/services/scholarships-internships"
                className="icon-nudge-group group flex items-center justify-between gap-4 px-6 py-5 transition-colors duration-150 first:rounded-t-xl last:rounded-b-xl hover:bg-[#F8FAFC]"
              >
                <div className="flex flex-col gap-1">
                  <h3 className="text-[19px] leading-7 font-semibold tracking-[-0.1px] text-[#0F172A] transition-colors duration-150 group-hover:text-[#2563EB]">
                    {item.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#475569]">{item.description}</p>
                </div>
                <ArrowRight
                  className="icon-nudge h-5 w-5 shrink-0 text-[#0D9488]"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </motion.div>
      </section>

      {/* 11. Final Call to Action (Bright Framed Community Card) */}
      <section
        id="join"
        aria-labelledby="join-heading"
        className="bg-white py-20 text-[#0F172A] md:py-28"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="mx-auto max-w-5xl px-6 md:px-12"
        >
          <div className="flex flex-col items-center gap-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-6 py-14 text-center shadow-sm md:px-14 md:py-16">
            <span className="h-1 w-12 rounded-full bg-[#F97316]" aria-hidden="true" />
            <h2
              id="join-heading"
              className="font-display text-balance text-[30px] leading-[36px] font-medium tracking-[-0.4px] text-[#0F172A] md:text-[46px] md:leading-[52px] md:tracking-[-0.75px]"
            >
              {ctaBlock.headline}
            </h2>
            <p className="max-w-xl text-pretty text-[18px] leading-[28px] text-[#475569]">
              {ctaBlock.subheadline}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                href={ctaBlock.ctaHref}
                className="pressable inline-flex items-center justify-center rounded-md bg-[#0D9488] px-10 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.1px] text-white shadow-sm transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
              >
                {ctaBlock.ctaLabel}
              </Link>
              <Link
                href={ctaBlock.secondaryCtaHref}
                className="pressable inline-flex items-center justify-center rounded-md border border-[#E2E8F0] bg-white px-8 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.1px] text-[#0F172A] shadow-xs transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB]"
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
