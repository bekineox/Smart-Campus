'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, Mail, ShieldCheck } from 'lucide-react';
import { fadeUp } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_CLUBS_PRESIDENT = {
  eyebrow: 'Clubs & Societies President',
  headline: 'Student Union Clubs & Societies Coordinator',
  subheadline: 'Main Campus · Student Union Annex Room 104 · clubs@amu.edu.et',
  body: 'Overseeing all chartered student clubs, societies, cultural ensembles, and campus volunteer networks across Arba Minch University—supporting charter approvals, activity grants, and student onboarding.',
  ctaLabel: 'Register a New Club',
  imageUrl: '/images/union/representation-assembly.jpg',
  imageAlt: 'President of Arba Minch University Student Clubs and Societies',
};

interface ClubsPresidentSectionProps {
  onOpenRegister: () => void;
}

export function ClubsPresidentSection({ onOpenRegister }: ClubsPresidentSectionProps) {
  const reduceMotion = useReducedMotion();
  const clubsPresident = useUnionBlock(
    'community-clubs',
    'clubs-president',
    DEFAULT_CLUBS_PRESIDENT,
  );

  return (
    <section
      id="clubs-president"
      aria-labelledby="clubs-president-heading"
      className="border-b border-[#E6E2DA] bg-white py-10 text-[#142438] md:py-12"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <div className="grid grid-cols-1 items-center gap-6 rounded-[2px] border border-[#E6E2DA] bg-[#F4F0E8]/45 p-5 md:grid-cols-12 md:gap-8 md:p-6">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="overflow-hidden rounded-[2px] border border-[#E6E2DA] bg-[#142438]">
              <img
                src={clubsPresident.imageUrl}
                alt={clubsPresident.imageAlt || `${clubsPresident.headline} portrait`}
                className="h-56 w-full object-cover object-top md:h-52"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 md:col-span-8 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#B98256]" aria-hidden="true" />
                <span>{clubsPresident.eyebrow}</span>
              </span>

              {clubsPresident.subheadline && (
                <span className="inline-flex items-center gap-1.5 text-[12.5px] leading-[18px] font-medium text-[#223146]">
                  <Mail className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                  <span>{clubsPresident.subheadline}</span>
                </span>
              )}
            </div>

            <h2
              id="clubs-president-heading"
              className="font-display text-balance text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-[#142438] md:text-[32px] md:leading-[38px]"
            >
              {clubsPresident.headline}
            </h2>

            <p className="max-w-3xl text-[14.5px] leading-[23px] text-[#667085]">
              {clubsPresident.body}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={onOpenRegister}
                className="pressable inline-flex items-center justify-center rounded-[2px] border border-[#142438] bg-white px-5 py-2.5 text-[13px] leading-4 font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#142438] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
              >
                {clubsPresident.ctaLabel || 'Propose a New Club'}
              </button>
              <a
                href="#club-discovery"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#83542C] underline decoration-[#B98256] underline-offset-4 transition-colors hover:text-[#142438]"
              >
                <span>Browse Directory</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
