'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  MessageSquareHeart,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { cardReveal, fadeUp, staggerContainer } from '@/features/landing/union-data';

interface CorePillarsGridProps {
  eventsCount: number;
  clubsCount: number;
  proposalsCount: number;
  resolvedIssuesCount: number;
  openIssuesCount: number;
}

export function CorePillarsGrid({
  eventsCount,
  clubsCount,
  proposalsCount,
  resolvedIssuesCount,
  openIssuesCount,
}: CorePillarsGridProps) {
  const reduceMotion = useReducedMotion();

  const pillars = [
    {
      id: 'events-pillar',
      tag: '01 / EVENTS & ACTIVITIES',
      title: 'Events & Activities',
      description:
        'Town halls, cultural nights, hackathons, and intramurals hosted by the Union and student clubs.',
      statLabel: 'This week',
      statValue: `${eventsCount} featured events`,
      href: '#events',
      cta: 'Browse events',
      icon: CalendarDays,
      highlight: false,
    },
    {
      id: 'clubs-pillar',
      tag: '02 / CLUBS & SOCIETIES',
      title: 'Clubs & Societies',
      description:
        'Explore academic, tech, arts, sports, and community organizations open for new members.',
      statLabel: 'Active groups',
      statValue: `${clubsCount} featured orgs`,
      href: '#clubs',
      cta: 'Explore clubs',
      icon: Users,
      highlight: false,
    },
    {
      id: 'voice-pillar',
      tag: '03 / STUDENT VOICE',
      title: 'Student Voice',
      description:
        'Back student petitions, pitch campus policy proposals, and vote in weekly Union agenda polls.',
      statLabel: 'Active proposals',
      statValue: `${proposalsCount} live petitions`,
      href: '#student-voice',
      cta: 'Vote & propose',
      icon: MessageSquareHeart,
      highlight: false,
    },
    {
      id: 'care-pillar',
      tag: '04 / CAMPUS CARE',
      title: 'Campus Care',
      description:
        'Built-in issue reporting & transparency tracker connecting students directly with Facilities teams.',
      statLabel: 'Track record',
      statValue: `${resolvedIssuesCount} solved · ${openIssuesCount} active`,
      href: '#campus-care',
      cta: 'View live map',
      icon: ShieldCheck,
      highlight: true,
    },
  ];

  return (
    <section id="pillars" className="border-b border-[#E4E7E6]" aria-labelledby="pillars-heading">
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={fadeUp}
        className="flex flex-col justify-between gap-4 px-4 py-12 sm:px-8 sm:py-16 md:flex-row md:items-end"
      >
        <div className="max-w-2xl">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#0F6B5B]">
            CORE UNION PILLARS
          </span>
          <h2
            id="pillars-heading"
            className="mt-2 text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-[#0A0F0E] sm:text-[34px]"
          >
            Everything campus life needs, built into one platform.
          </h2>
        </div>
        <p className="max-w-md text-[14px] leading-relaxed text-[#52605C]">
          From student-run events and club discovery to advocacy polls and facility accountability.
        </p>
      </motion.div>

      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={staggerContainer}
        className="grid grid-cols-1 divide-y divide-[#E4E7E6] border-t border-[#E4E7E6] sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0"
      >
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <motion.a
              key={pillar.id}
              href={pillar.href}
              variants={cardReveal}
              className={`icon-nudge-group pressable group flex flex-col justify-between p-6 transition-colors duration-150 sm:p-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F6B5B] ${
                pillar.highlight
                  ? 'bg-[#F3F9F6] hover:bg-[#EBF5F0]'
                  : 'bg-white hover:bg-[#FAFAFA]'
              }`}
            >
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <span className="font-mono text-[10.5px] font-medium tracking-[0.1em] text-[#667570]">
                    {pillar.tag}
                  </span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors duration-150 ${
                      pillar.highlight
                        ? 'border-[#0F6B5B] bg-[#0F6B5B] text-white'
                        : 'border-[#E4E7E6] bg-[#FAFAFA] text-[#0A0F0E] group-hover:border-[#0F6B5B]/40 group-hover:text-[#0F6B5B]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
                <h3 className="text-[17px] font-semibold tracking-tight text-[#0A0F0E]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#52605C]">
                  {pillar.description}
                </p>
              </div>

              <div className="mt-8 flex items-end justify-between border-t border-[#E4E7E6] pt-4 text-[12px]">
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[#667570]">
                    {pillar.statLabel}
                  </span>
                  <span className="mt-0.5 block font-medium tabular-nums text-[#0A0F0E]">
                    {pillar.statValue}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-medium text-[#0F6B5B]">
                  <span>{pillar.cta}</span>
                  <ArrowRight className="icon-nudge h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </motion.a>
          );
        })}
      </motion.div>
    </section>
  );
}
