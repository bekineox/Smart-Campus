'use client';

import React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { CAREER_ADVISORY_PILLARS } from '../services-data';
import { fadeUp, staggerContainer } from '../union-data';
import { useUnionBlock } from '../useUnionContent';

const DEFAULT_SCHOLARSHIPS_ADVISORY = {
  eyebrow: 'Union Career Advisory',
  headline: 'Application support at every step.',
  subheadline:
    'Visit the Student Union Academic & Career Desk at Main Campus Student Center (Room 104) for document endorsements, placement verification, and fellowship essay reviews.',
  body: 'Prepare your next milestone with union support.',
  ctaLabel: 'Academic & Innovation Hub',
  ctaHref: '/community/academic-innovation',
  secondaryCtaLabel: 'Upcoming Career Workshops',
  secondaryCtaHref: '/activities',
  meta: {
    items: CAREER_ADVISORY_PILLARS.map((p, idx) => ({
      id: `adv-${idx + 1}`,
      subtitle: p.schedule,
      title: p.title,
      description: p.description,
    })),
  },
};

export function ScholarshipsAdvisorySection() {
  const reduceMotion = useReducedMotion();
  const advBlock = useUnionBlock('services-scholarships', 'advisory', DEFAULT_SCHOLARSHIPS_ADVISORY);
  const advisoryPillars = (advBlock.meta?.items ?? DEFAULT_SCHOLARSHIPS_ADVISORY.meta.items).map(
    (item, idx) => {
      const def = CAREER_ADVISORY_PILLARS[idx % CAREER_ADVISORY_PILLARS.length];
      return {
        schedule: item.subtitle || def.schedule,
        title: item.title,
        description: item.description || def.description,
      };
    }
  );

  return (
    <>
      {/* SECTION C — UNION CAREER & ENDORSEMENT SUPPORT (PURE WHITE) */}
      <section
        id="application-support"
        aria-labelledby="application-support-heading"
        className="bg-white py-16 text-[#142438] md:py-24"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-6 md:px-12 lg:grid-cols-12">
          <motion.div
            variants={staggerContainer}
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="flex flex-col gap-4 lg:col-span-5"
          >
            <motion.span
              variants={fadeUp}
              className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#364B41]"
            >
              {advBlock.eyebrow}
            </motion.span>
            <motion.h2
              id="application-support-heading"
              variants={fadeUp}
              className="font-display text-balance text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]"
            >
              {advBlock.headline}
            </motion.h2>
            <motion.p variants={fadeUp} className="text-[16px] leading-[26px] text-[#667085]">
              {advBlock.subheadline}
            </motion.p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7"
          >
            {advisoryPillars.map((pillar, idx) => (
              <motion.div
                key={pillar.title}
                variants={fadeUp}
                className={`border-t pt-4 ${
                  idx < 2 ? 'border-[#B98256]' : 'border-[#E6E2DA]'
                }`}
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[#83542C]">
                  {pillar.schedule}
                </span>
                <h3 className="mt-1 text-[18px] leading-6 font-semibold text-[#142438]">
                  {pillar.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-[22px] text-[#667085]">
                  {pillar.description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* SECTION D — CLOSING CTA (MIDNIGHT INK) */}
      <section className="border-t border-[#38485D] bg-[#142438] py-20 text-center text-white md:py-28">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 md:px-12">
          <span className="h-px w-12 bg-[#B98256]" aria-hidden="true" />
          <h2 className="font-display text-balance text-[30px] leading-[1.15] font-medium text-white md:text-[44px] md:leading-[52px]">
            {advBlock.body}
          </h2>
          <p className="max-w-xl text-[16px] leading-[26px] text-[#F4F0E8]/80">
            Pair academic research societies and campus leadership workshops with upcoming funding cycles.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href={advBlock.ctaHref}
              className="pressable rounded-[2px] bg-[#B98256] px-8 py-3.5 text-[14px] font-medium text-[#142438] transition-colors hover:bg-[#83542C] hover:text-white"
            >
              {advBlock.ctaLabel}
            </Link>
            <Link
              href={advBlock.secondaryCtaHref}
              className="pressable rounded-[2px] border border-[#38485D] bg-[#223146] px-8 py-3.5 text-[14px] font-medium text-white transition-colors hover:border-[#B98256] hover:text-[#B98256]"
            >
              {advBlock.secondaryCtaLabel}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
