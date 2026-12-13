'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  LifeBuoy,
  MapPin,
  PlusCircle,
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
    <div className="space-y-10 py-6">
      {/* MEET YOUR UNION REPS */}
      <motion.section
        id="union-reps"
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={fadeUp}
        aria-labelledby="union-reps-heading"
        className="w-full"
      >
        <div className="mb-7 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
              MEET YOUR UNION REPS
            </span>
            <h2
              id="union-reps-heading"
              className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
            >
              Elected student representatives working for you.
            </h2>
          </div>
          <p className="max-w-md text-[13.5px] text-[#3E5C50]">
            Drop by open office hours in the Student Center or reach out through your Student Portal.
          </p>
        </div>

        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={staggerContainer}
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {UNION_EXECUTIVES.map((rep) => (
            <motion.article
              key={rep.id}
              variants={cardReveal}
              className="card-lift flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-white p-5 shadow-card hover:border-[#8EB69B] hover:shadow-card-hover"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#DAF1DE] text-[14px] font-semibold text-[#0F3D36] ring-1 ring-[#8EB69B]/50">
                    {rep.initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-[16px] font-semibold text-[#051F20]">{rep.name}</h3>
                    <p className="truncate text-[12px] font-semibold text-[#0F6B5B]">{rep.role}</p>
                  </div>
                </div>

                <p className="mt-2.5 text-[11.5px] font-medium text-[#3E5C50]">{rep.faculty}</p>
                <p className="mt-2 text-[13px] leading-relaxed text-[#3E5C50]">{rep.focus}</p>
              </div>

              <div className="mt-4 space-y-1.5 rounded-lg bg-[#EDF5F0] p-3 text-[11.5px] text-[#235347]">
                <div className="flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#0F6B5B]" aria-hidden="true" />
                  <span>{rep.officeHours}</span>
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
        className="w-full rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card sm:p-8"
      >
        <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
              GOVERNANCE &amp; STUDENT HELP
            </span>
            <h3
              id="union-resources-heading"
              className="mt-1 text-[24px] leading-8 font-semibold tracking-[-0.02em] text-[#051F20]"
            >
              Constitution, bylaws, and student support links.
            </h3>
          </div>
          <span className="text-[12.5px] text-[#3E5C50]">
            Student Center Help Desk · Open Mon–Fri
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {UNION_RESOURCES.map((resource) => (
            <Link
              key={resource.id}
              href={resource.href}
              className="card-lift icon-nudge-group pressable group flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-4 hover:border-[#8EB69B] hover:bg-white hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="rounded bg-[#EAF4EE] px-2 py-0.5 text-[10.5px] font-semibold text-[#235347]">
                    {resource.category}
                  </span>
                  <ResourceIcon category={resource.category} />
                </div>
                <h4 className="text-[15.5px] font-semibold text-[#051F20]">{resource.title}</h4>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#3E5C50]">
                  {resource.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#D7E7DE] pt-2.5 text-[11.5px]">
                <span className="text-[#3E5C50]">{resource.meta}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#0F6B5B]">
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
        className="relative w-full overflow-hidden rounded-2xl border border-[#8EB69B]/55 bg-[#DAF1DE]/55 p-10 text-center shadow-card sm:p-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35 bg-[radial-gradient(#0F6B5B_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_55%_55%_at_50%_50%,#000_45%,transparent_100%)]"
        />

        <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
            GET INVOLVED
          </span>
          <h2
            id="final-cta-heading"
            className="mt-1 text-[30px] leading-10 font-semibold tracking-[-0.03em] text-[#051F20] sm:text-[38px]"
          >
            Your campus works better when every student has a voice.
          </h2>
          <p className="mt-3 text-balance text-[15px] leading-6 text-[#235347]">
            Join the Student Portal to RSVP for campus events, connect with clubs, back proposals,
            or submit a Campus Care report in seconds.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="pressable icon-nudge-group inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0F6B5B] px-6 text-[13px] font-semibold text-white shadow-sm hover:bg-[#0F3D36] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
            >
              <span>Join Student Portal</span>
              <ArrowRight className="icon-nudge h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/student/report-issue"
              className="pressable inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#D7E7DE] bg-white px-6 text-[13px] font-medium text-[#051F20] shadow-xs hover:border-[#8EB69B] hover:bg-[#EAF4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
            >
              <PlusCircle className="h-4 w-4 text-[#0F6B5B]" aria-hidden="true" />
              <span>Report a Campus Issue</span>
            </Link>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
