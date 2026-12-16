'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, Mail, ShieldCheck } from 'lucide-react';
import { fadeUp } from '@/features/landing/union-data';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_CLUBS_PRESIDENT = {
  eyebrow: 'Clubs & Societies President',
  headline: 'Student Union Clubs & Societies Coordinator',
  subheadline: 'Main Campus · Student Union Annex Room 104 · clubs@amu.edu.et',
  body: 'Overseeing all chartered student clubs, societies, cultural ensembles, and campus volunteer networks across Arba Minch University—supporting activity grants, compliance, and student onboarding.',
  imageUrl: '/images/union/representation-assembly.jpg',
  imageAlt: 'President of Arba Minch University Student Clubs and Societies',
};

export function ClubsPresidentSection() {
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
      className="border-b border-border bg-white py-10 text-foreground md:py-12"
    >
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        className="mx-auto max-w-7xl px-6 md:px-12"
      >
        <div className="grid grid-cols-1 items-center gap-6 rounded-md border border-border bg-background p-5 md:grid-cols-12 md:gap-8 md:p-6">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="overflow-hidden rounded-md border border-border bg-[#09090D]">
              <img
                src={clubsPresident.imageUrl}
                alt={clubsPresident.imageAlt || `${clubsPresident.headline} portrait`}
                className="h-56 w-full object-cover object-top md:h-52"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 md:col-span-8 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] leading-4 font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-signal)]" aria-hidden="true" />
                <span>{clubsPresident.eyebrow}</span>
              </span>

              {clubsPresident.subheadline && (
                <span className="inline-flex items-center gap-1.5 text-[12.5px] leading-[18px] font-medium text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 text-[var(--accent-signal-foreground)]" aria-hidden="true" />
                  <span>{clubsPresident.subheadline}</span>
                </span>
              )}
            </div>

            <h2
              id="clubs-president-heading"
              className="text-balance text-[24px] leading-[30px] font-medium tracking-[-0.2px] text-foreground md:text-[32px] md:leading-[38px]"
            >
              {clubsPresident.headline}
            </h2>

            <p className="max-w-3xl text-[14.5px] leading-[23px] text-muted-foreground">
              {clubsPresident.body}
            </p>

            <div className="pt-1">
              <a
                href="#club-discovery"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent-signal-foreground)] underline decoration-[#3B82F6] underline-offset-4 transition-colors hover:text-foreground"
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
