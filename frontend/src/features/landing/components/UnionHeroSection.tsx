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
      className="relative flex min-h-[820px] items-end overflow-hidden bg-[#142438] text-white lg:min-h-screen"
    >
      {/* Campus Aerial / Courtyard Hero Image */}
      <img
        src={block.imageUrl}
        alt={block.imageAlt}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Midnight Ink Scrim for Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#142438] via-[#142438]/80 to-[#142438]/55"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12 md:pb-24">
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          variants={staggerContainer}
          className="flex max-w-3xl flex-col gap-6"
        >
          <motion.span
            variants={fadeUp}
            className="text-[12px] leading-4 font-semibold uppercase tracking-[0.14em] text-[#FFEDE3]"
          >
            {block.eyebrow}
          </motion.span>

          <motion.h1
            id="hero-heading"
            variants={fadeUp}
            className="font-display text-balance text-[38px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[52px] md:text-[64px] md:leading-[70px] md:tracking-[-1px]"
          >
            {block.headline}
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="max-w-xl text-pretty text-[18px] leading-[28px] text-[#F4F0E8]"
          >
            {block.subheadline}
          </motion.p>

          <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href={block.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-[2px] bg-[#B98256] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              {block.ctaLabel}
            </a>
            <a
              href={block.secondaryCtaHref}
              className="pressable inline-flex items-center justify-center rounded-[2px] border border-[#F4F0E8] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-[#142438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F0E8]"
            >
              {block.secondaryCtaLabel}
            </a>
          </motion.div>
        </motion.div>

        {/* Subtle Scroll Indicator */}
        <div className="mt-12 flex items-center gap-2 text-[#F4F0E8]/80">
          <span className="h-px w-8 bg-[#B98256]" aria-hidden="true" />
          <a
            href="#about"
            className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] transition-colors duration-150 hover:text-[#B98256]"
          >
            Scroll to explore
          </a>
        </div>
      </div>
    </section>
  );
}
