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
        'Our built-in issue reporting & transparency tracker connecting students directly with Facilities teams.',
      statLabel: 'Track record',
      statValue: `${resolvedIssuesCount} solved · ${openIssuesCount} active`,
      href: '#campus-care',
      cta: 'View live map',
      icon: ShieldCheck,
      highlight: true,
    },
  ];

  return (
    <section id="pillars" className="w-full py-12 sm:py-14" aria-labelledby="pillars-heading">
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={fadeUp}
        className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end"
      >
        <div className="max-w-2xl">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
            CORE UNION PILLARS
          </span>
          <h2
            id="pillars-heading"
            className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
          >
            Everything campus life needs, built into one platform.
          </h2>
        </div>
        <p className="max-w-md text-[13.5px] text-[#3E5C50]">
          From student-run events and club discovery to advocacy polls and facility accountability.
        </p>
      </motion.div>

      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={staggerContainer}
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <motion.a
              key={pillar.id}
              href={pillar.href}
              variants={cardReveal}
              className={`card-lift icon-nudge-group pressable group flex flex-col justify-between rounded-xl border p-5 shadow-card hover:border-[#8EB69B] hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2 ${
                pillar.highlight
                  ? 'border-[#8EB69B] bg-[#DAF1DE]/45'
                  : 'border-[#D7E7DE] bg-white'
              }`}
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold tracking-wider text-[#0F6B5B]">
                    {pillar.tag}
                  </span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150 ${
                      pillar.highlight
                        ? 'bg-[#0F6B5B] text-white'
                        : 'bg-[#EAF4EE] text-[#0F6B5B] group-hover:bg-[#DAF1DE]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
                <h3 className="text-[17px] font-semibold text-[#051F20]">{pillar.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#3E5C50]">
                  {pillar.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-lg bg-[#EDF5F0] px-3 py-2 text-[11.5px]">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#3E5C50]">
                    {pillar.statLabel}
                  </span>
                  <span className="font-semibold text-[#051F20]">{pillar.statValue}</span>
                </div>
                <span className="inline-flex items-center gap-1 font-semibold text-[#0F6B5B]">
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
