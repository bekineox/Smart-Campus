'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { fadeUp } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_ABOUT_IMPACT = {
  eyebrow: 'OUR IMPACT',
  headline: 'Work grounded in everyday student life.',
  subheadline:
    'From university-wide campus representation to real-time Campus Care resolution tracking, every milestone reflects collective student action.',
  imageUrl: '/images/union/about-impact.jpg',
  imageAlt: 'Students walking along a sunlit tree-lined pathway at Arba Minch University',
  meta: {
    items: [
      {
        id: 'imp-1',
        title: '6 Campuses',
        subtitle: 'Campuses Represented',
        description:
          'Main, Chamo, Abaya, Kulfo, Sawla, and Nech Sar unified under one Student Council.',
      },
      {
        id: 'imp-2',
        title: '28+ Societies',
        subtitle: 'Active Student Clubs',
        description:
          'Registered academic, technical, cultural, athletic, and volunteer organizations.',
      },
    ],
  },
};

const DEFAULT_ABOUT_JOIN = {
  headline: 'Your voice belongs here.',
  subheadline:
    'Be part of a community that believes in representation, collaboration and meaningful change.',
  ctaLabel: 'Join the Union',
  ctaHref: '/register',
  secondaryCtaLabel: 'Report a Campus Issue',
  secondaryCtaHref: '/services/report-issue',
};

interface AboutImpactAndCtaProps {
  resolvedIssuesCount: number | null;
  openIssuesCount: number | null;
}

export function AboutImpactAndCta({
  resolvedIssuesCount,
  openIssuesCount,
}: AboutImpactAndCtaProps) {
  const reduceMotion = useReducedMotion();
  const impactBlock = useUnionBlock('about', 'impact', DEFAULT_ABOUT_IMPACT);
  const joinBlock = useUnionBlock('about', 'join', DEFAULT_ABOUT_JOIN);

  return (
    <>
      {/* 8. Our Impact (Pure White) */}
      <section
        id="impact"
        aria-labelledby="impact-heading"
        className="bg-white py-16 text-[#142438] md:py-24"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
          className="mx-auto flex max-w-7xl flex-col gap-12 px-6 md:px-12"
        >
          <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-2 lg:col-span-6">
              <span className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#364B41]">
                {impactBlock.eyebrow}
              </span>
              <h2
                id="impact-heading"
                className="text-balance text-[28px] leading-[34px] font-medium tracking-[-0.25px] text-[#142438] md:text-[40px] md:leading-[46px] md:tracking-[-0.5px]"
              >
                {impactBlock.headline}
              </h2>
            </div>
            <div className="lg:col-span-6">
              <p className="text-pretty text-[16px] leading-[26px] text-[#667085]">
                {impactBlock.subheadline}
              </p>
            </div>
          </div>

          <figure className="overflow-hidden rounded-md">
            <img
              src={impactBlock.imageUrl}
              alt={impactBlock.imageAlt}
              loading="lazy"
              decoding="async"
              className="aspect-[16/9] w-full object-cover"
            />
          </figure>

          <div className="grid grid-cols-1 gap-8 border-t border-[#E6E2DA] pt-6 md:grid-cols-3">
            {(impactBlock.meta?.items ?? DEFAULT_ABOUT_IMPACT.meta.items).slice(0, 2).map((stat) => (
              <div key={stat.id} className="flex flex-col gap-1">
                <span className="text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-[#142438] md:text-[32px] md:leading-[38px]">
                  {stat.title}
                </span>
                <span className="text-[16px] leading-6 font-semibold text-[#83542C]">
                  {stat.subtitle}
                </span>
                <p className="text-[14px] leading-[22px] text-[#667085]">{stat.description}</p>
              </div>
            ))}

            <div className="flex flex-col gap-1">
              <span className="text-[24px] leading-[30px] font-medium tracking-[-0.2px] tabular-nums text-[#142438] md:text-[32px] md:leading-[38px]">
                {resolvedIssuesCount !== null ? `${resolvedIssuesCount} Resolved` : 'Live Tracking'}
              </span>
              <span className="text-[16px] leading-6 font-semibold text-[#83542C]">
                Campus Care Initiatives
              </span>
              <p className="text-[14px] leading-[22px] text-[#667085]">
                {resolvedIssuesCount !== null && openIssuesCount !== null
                  ? `Student-verified facility fixes closed alongside ${openIssuesCount} active Campus Care cases.`
                  : 'Student-verified facility fixes and active Campus Care cases tracked transparently.'}
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 9. Join Our Community (Midnight Ink) */}
      <section
        id="join"
        aria-labelledby="about-join-heading"
        className="border-t border-[#38485D] bg-[#142438] py-24 text-white md:py-32"
      >
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 text-center md:px-12"
        >
          <span className="h-px w-12 bg-[#B98256]" aria-hidden="true" />
          <h2
            id="about-join-heading"
            className="text-balance text-[30px] leading-[36px] font-medium tracking-[-0.4px] text-white md:text-[48px] md:leading-[54px] md:tracking-[-0.75px]"
          >
            {joinBlock.headline}
          </h2>
          <p className="max-w-xl text-pretty text-[18px] leading-[28px] text-[#F4F0E8]">
            {joinBlock.subheadline}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href={joinBlock.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-md bg-[#B98256] px-12 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              {joinBlock.ctaLabel}
            </Link>
            <Link
              href={joinBlock.secondaryCtaHref}
              className="pressable inline-flex items-center justify-center rounded-md border border-[#38485D] px-8 py-4 text-[14px] leading-5 font-medium tracking-[0.2px] text-[#F4F0E8] transition-colors duration-150 hover:border-[#B98256] hover:text-white"
            >
              {joinBlock.secondaryCtaLabel}
            </Link>
          </div>
        </motion.div>
      </section>
    </>
  );
}
