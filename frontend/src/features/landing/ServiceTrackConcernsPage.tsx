'use client';

import React from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { TrackConcernsBoard } from './components/TrackConcernsBoard';
import { EASE_OUT } from './union-data';

export function ServiceTrackConcernsPage() {
  const reduceMotion = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F4F0E8] text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438]">
        <LandingHeader activePage="services-track" />
        <main>
          <section className="relative flex min-h-[70vh] items-end overflow-hidden bg-[#142438] text-white">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <img
                src="/images/union/representation-assembly.jpg"
                alt="AMU Student Union council delegates reviewing campus concerns"
                className="h-full w-full object-cover opacity-55"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#142438] via-[#142438]/85 to-[#142438]/55"
              />
            </div>

            <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-32 pb-16 md:px-12 md:pb-20">
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                transition={{ duration: 0.65, ease: EASE_OUT }}
                className="flex max-w-3xl flex-col gap-4"
              >
                <nav
                  aria-label="Breadcrumb"
                  className="flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-[1.2px]"
                >
                  <Link href="/" className="text-[#F4F0E8]/80 transition-colors hover:text-[#FFEDE3]">
                    Home
                  </Link>
                  <span className="text-[#FFEDE3]" aria-hidden="true">
                    /
                  </span>
                  <span className="text-[#F4F0E8]/80">Student Services</span>
                  <span className="text-[#FFEDE3]" aria-hidden="true">
                    /
                  </span>
                  <span className="text-[#FFEDE3]">Track Reported Concerns</span>
                </nav>

                <h1 className="font-display text-balance text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] lg:text-[60px] lg:leading-[66px]">
                  Transparent follow-through on every concern.
                </h1>

                <p className="max-w-2xl text-pretty text-[17px] leading-[28px] text-[#F4F0E8]/90 sm:text-[18px]">
                  Follow live Campus Care progress across water, electrical, ICT, and dormitory
                  units—or sign in to check private updates on reports you submitted.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href="/student/my-reports"
                    className="pressable inline-flex items-center justify-center rounded-[2px] bg-[#B98256] px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                  >
                    Open My Submitted Reports
                  </Link>
                  <Link
                    href="/services/report-issue"
                    className="pressable inline-flex items-center justify-center rounded-[2px] border border-[#F4F0E8]/60 px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-[#142438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                  >
                    Report a New Issue
                  </Link>
                </div>
              </motion.div>
            </div>
          </section>

          <TrackConcernsBoard />

          {/* Closing Accountability CTA */}
          <section className="bg-white py-16 text-center text-[#142438] md:py-24">
            <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-6 md:px-12">
              <span className="h-px w-12 bg-[#B98256]" aria-hidden="true" />
              <h2 className="font-display text-[28px] leading-[34px] font-medium text-[#142438] md:text-[40px] md:leading-[46px]">
                Need direct Student Union escalation?
              </h2>
              <p className="text-[16px] leading-[26px] text-[#667085]">
                Unresolved cases exceeding SLA thresholds are automatically flagged to the Student
                Welfare Committee cabinet review every Thursday.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <Link
                  href="/student/report-issue"
                  className="pressable rounded-[2px] bg-[#142438] px-7 py-3.5 text-[14px] font-medium text-white hover:bg-[#B98256] hover:text-[#142438]"
                >
                  Submit a Concern
                </Link>
                <Link
                  href="/about#leadership"
                  className="pressable rounded-[2px] border border-[#142438] px-7 py-3.5 text-[14px] font-medium text-[#142438] hover:bg-[#142438] hover:text-white"
                >
                  View Welfare Representatives
                </Link>
              </div>
            </div>
          </section>
        </main>
        <LandingFooter />
      </div>
    </MotionConfig>
  );
}
