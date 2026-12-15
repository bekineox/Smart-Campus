'use client';

import React from 'react';
import Link from 'next/link';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { LandingHeader } from './components/LandingHeader';
import { LandingFooter } from './components/LandingFooter';
import { ScholarshipsDirectorySection } from './components/ScholarshipsDirectorySection';
import { ScholarshipsAdvisorySection } from './components/ScholarshipsAdvisorySection';
import { EASE_OUT } from './union-data';
import { UnionContentProvider } from './useUnionContent';

export function ServiceScholarshipsPage() {
  const reduceMotion = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <UnionContentProvider>
        <div className="min-h-screen bg-[#F4F0E8] text-[#142438] antialiased selection:bg-[#B98256] selection:text-[#142438]">
        <LandingHeader activePage="services-scholarships" />
        <main>
          <section className="relative flex min-h-[72vh] items-end overflow-hidden bg-[#142438] text-white">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <img
                src="/images/union/news-library.jpg"
                alt="Students collaborating on scholarship and research preparation in the university library"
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
                  <span className="text-[#FFEDE3]">Scholarships &amp; Internships</span>
                </nav>

                <h1 className="font-display text-balance text-[34px] leading-[1.12] font-medium tracking-[-0.02em] text-white sm:text-[48px] lg:text-[60px] lg:leading-[66px]">
                  Fund your studies. Launch your career.
                </h1>

                <p className="max-w-2xl text-pretty text-[17px] leading-[28px] text-[#F4F0E8]/90 sm:text-[18px]">
                  Curated scholarships, paid summer internships, student research grants, and union
                  endorsement clinics built for Arba Minch University students.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <a
                    href="#opportunities-directory"
                    className="pressable inline-flex items-center justify-center rounded-[2px] bg-[#B98256] px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                  >
                    Browse Opportunities
                  </a>
                  <a
                    href="#application-support"
                    className="pressable inline-flex items-center justify-center rounded-[2px] border border-[#F4F0E8]/60 px-7 py-3.5 text-[14px] font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:bg-white hover:text-[#142438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                  >
                    Union Career Advisory
                  </a>
                </div>
              </motion.div>
            </div>
          </section>

          <ScholarshipsDirectorySection />
          <ScholarshipsAdvisorySection />
        </main>
        <LandingFooter />
      </div>
      </UnionContentProvider>
    </MotionConfig>
  );
}
