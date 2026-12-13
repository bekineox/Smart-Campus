'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  LifeBuoy,
  MapPin,
  Shield,
  Users,
} from 'lucide-react';
import {
  UNION_EXECUTIVES,
  UNION_RESOURCES,
  cardReveal,
  fadeUp,
  staggerContainer,
} from '@/features/landing/union-data';

function ResourceIcon({ category }: { category: string }) {
  switch (category) {
    case 'Governance':
      return <BookOpen className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />;
    case 'Clubs':
      return <Users className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />;
    case 'Safety':
      return <Shield className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />;
    default:
      return <LifeBuoy className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />;
  }
}

export function RepsAndResourcesSection() {
  const reduceMotion = useReducedMotion();

  return (
    <div>
      {/* MEET YOUR UNION REPS */}
      <motion.section
        id="union-reps"
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        aria-labelledby="union-reps-heading"
        className="border-b border-[#E4E7E6]"
      >
        <div className="flex flex-col justify-between gap-4 px-4 py-12 sm:px-8 sm:py-16 md:flex-row md:items-end">
          <div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#0F6B5B]">
              MEET YOUR UNION REPS
            </span>
            <h2
              id="union-reps-heading"
              className="mt-2 text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-[#0A0F0E] sm:text-[34px]"
            >
              Elected student representatives working for you.
            </h2>
          </div>
          <p className="max-w-md text-[14px] leading-relaxed text-[#52605C]">
            Drop by open office hours in the Student Center or reach out through your Student Portal.
          </p>
        </div>

        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={staggerContainer}
          className="grid grid-cols-1 divide-y divide-[#E4E7E6] border-t border-[#E4E7E6] sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0"
        >
          {UNION_EXECUTIVES.map((rep) => (
            <motion.article
              key={rep.id}
              variants={cardReveal}
              className="flex flex-col justify-between bg-white p-6 transition-colors duration-150 hover:bg-[#FAFAFA]"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C6E5DC] bg-[#EDF8F4] font-mono text-[12.5px] font-semibold text-[#0F6B5B]">
                    {rep.initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-[15.5px] font-semibold tracking-tight text-[#0A0F0E]">
                      {rep.name}
                    </h3>
                    <p className="truncate text-[12px] font-medium text-[#0F6B5B]">{rep.role}</p>
                  </div>
                </div>

                <p className="mt-3 font-mono text-[11px] text-[#667570]">{rep.faculty}</p>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#52605C]">{rep.focus}</p>
              </div>

              <div className="mt-6 space-y-1.5 border-t border-[#E4E7E6] pt-3.5 text-[12px] text-[#52605C]">
                <div className="flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
                  <span className="tabular-nums">{rep.officeHours}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
                  <span>{rep.room}</span>
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>
      </motion.section>

      {/* CONSTITUTION, BYLAWS & STUDENT HELP RESOURCES */}
      <motion.section
        id="union-resources"
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        aria-labelledby="union-resources-heading"
        className="border-b border-[#E4E7E6] bg-[#FAFAFA]/50 px-4 py-14 sm:px-8 sm:py-16"
      >
        <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#0F6B5B]">
              GOVERNANCE &amp; STUDENT HELP
            </span>
            <h3
              id="union-resources-heading"
              className="mt-2 text-[24px] leading-8 font-semibold tracking-[-0.025em] text-[#0A0F0E]"
            >
              Constitution, bylaws, and student support links.
            </h3>
          </div>
          <span className="font-mono text-[11.5px] text-[#667570]">
            Student Center Help Desk · Mon–Fri
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {UNION_RESOURCES.map((resource) => (
            <Link
              key={resource.id}
              href={resource.href}
              className="card-lift icon-nudge-group pressable group flex flex-col justify-between rounded-xl border border-[#E4E7E6] bg-white p-5 hover:border-[#B9C4C0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#667570]">
                    {resource.category}
                  </span>
                  <ResourceIcon category={resource.category} />
                </div>
                <h4 className="text-[15.5px] font-semibold tracking-tight text-[#0A0F0E]">
                  {resource.title}
                </h4>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#52605C]">
                  {resource.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E4E7E6] pt-3 text-[12px]">
                <span className="font-mono text-[11px] text-[#667570]">{resource.meta}</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#0F6B5B]">
                  <span>Open</span>
                  <ArrowRight className="icon-nudge h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </motion.section>

      {/* FINAL STUDENT UNION CTA */}
      <motion.section
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={fadeUp}
        aria-labelledby="final-cta-heading"
        className="relative overflow-hidden px-4 py-20 text-center sm:px-8 sm:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#E4E7E6_1px,transparent_1px),linear-gradient(to_bottom,#E4E7E6_1px,transparent_1px)] [background-size:48px_48px] opacity-30 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_30%,transparent_100%)]"
        />

        <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#0F6B5B]">
            GET INVOLVED
          </span>
          <h2
            id="final-cta-heading"
            className="mt-2.5 text-[32px] leading-[1.12] font-semibold tracking-[-0.035em] text-[#0A0F0E] sm:text-[42px]"
          >
            Your campus works better when every student has a voice.
          </h2>
          <p className="mt-3.5 text-balance text-[15.5px] leading-7 text-[#52605C]">
            Join the Student Portal to RSVP for campus events, connect with clubs, back proposals,
            or submit a Campus Care report in seconds.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="pressable icon-nudge-group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0A0F0E] px-6 text-[13.5px] font-medium text-white hover:bg-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
            >
              <span>Join Student Portal</span>
              <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/student/report-issue"
              className="pressable inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#D4DCD9] bg-white px-6 text-[13.5px] font-medium text-[#0A0F0E] hover:border-[#0F6B5B] hover:bg-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
            >
              <span>Report a Campus Issue</span>
              <ArrowUpRight className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
