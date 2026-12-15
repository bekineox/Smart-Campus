'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_HERO = {
  eyebrow: 'Arba Minch University · Student Union',
  headline: 'Where voices become a force.',
  subheadline: 'A community built on representation, opportunity and the power of students.',
  ctaLabel: 'Discover the Union',
  ctaHref: '#about',
  secondaryCtaLabel: 'Explore Our Community',
  secondaryCtaHref: '#community',
  imageUrl: '/images/union/hero-campus.jpg',
  imageAlt: 'Arba Minch University main campus courtyard and architecture',
};

export function UnionHeroSection() {
  const reduceMotion = useReducedMotion();
  const block = useUnionBlock('home', 'hero', DEFAULT_HERO);

  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-[#E2E8F0] bg-[#F8FAFC] pt-28 pb-16 text-[#0F172A] md:pt-36 md:pb-24"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-6 md:px-12 lg:grid-cols-12 lg:gap-12">
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          variants={staggerContainer}
          className="flex flex-col gap-6 lg:col-span-6"
        >
          <motion.span
            variants={fadeUp}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-1.5 text-[12px] leading-4 font-semibold uppercase tracking-[0.1em] text-[#1D4ED8]"
          >
            <span className="h-2 w-2 rounded-full bg-[#F97316]" aria-hidden="true" />
            <span>{block.eyebrow}</span>
          </motion.span>

          <motion.h1
            id="hero-heading"
            variants={fadeUp}
            className="font-display text-balance text-[38px] leading-[1.1] font-medium tracking-[-0.02em] text-[#0F172A] sm:text-[50px] md:text-[60px] md:leading-[66px] md:tracking-[-1px]"
          >
            {block.headline}
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="max-w-xl text-pretty text-[18px] leading-[28px] text-[#475569]"
          >
            {block.subheadline}
          </motion.p>

          <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href={block.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-md bg-[#0D9488] px-7 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.1px] text-white shadow-sm transition-colors duration-150 hover:bg-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
            >
              {block.ctaLabel}
            </a>
            <a
              href={block.secondaryCtaHref}
              className="pressable inline-flex items-center justify-center rounded-md border border-[#E2E8F0] bg-white px-7 py-3.5 text-[14px] leading-5 font-semibold tracking-[0.1px] text-[#0F172A] shadow-xs transition-colors duration-150 hover:border-[#2563EB] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              {block.secondaryCtaLabel}
            </a>
          </motion.div>

          {/* Subtle Scroll Indicator */}
          <div className="mt-4 flex items-center gap-2 text-[#475569]">
            <span className="h-px w-8 bg-[#2563EB]" aria-hidden="true" />
            <a
              href="#about"
              className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#475569] transition-colors duration-150 hover:text-[#2563EB]"
            >
              Scroll to explore
            </a>
          </div>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          variants={fadeUp}
          className="lg:col-span-6"
        >
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 shadow-md">
            <div className="relative overflow-hidden rounded-lg">
              <img
                src={block.imageUrl}
                alt={block.imageAlt}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 pb-1 text-[12.5px]">
              <span className="inline-flex items-center gap-2 font-medium text-[#0F172A]">
                <span className="h-2 w-2 rounded-full bg-[#0D9488]" aria-hidden="true" />
                Serving all 6 AMU Campuses
              </span>
              <span className="font-semibold text-[#2563EB]">Student Governance &amp; Care</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
