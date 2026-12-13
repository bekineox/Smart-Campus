'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';
import { EASE_OUT } from '@/features/landing/union-data';

const NAV_LINKS = [
  { label: 'Pulse', href: '#campus-pulse' },
  { label: 'Events', href: '#events' },
  { label: 'Clubs', href: '#clubs' },
  { label: 'Student Voice', href: '#student-voice' },
  { label: 'Campus Care', href: '#campus-care' },
  { label: 'Reps', href: '#union-reps' },
];

export function LandingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        setScrollProgress(Math.min(1, Math.max(0, y / docHeight)));
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-[background-color,border-color] duration-200 ${
        scrolled
          ? 'border-[#E4E7E6] bg-white/85 backdrop-blur-xl'
          : 'border-[#E4E7E6]/80 bg-[#FAFAFA]/85 backdrop-blur-xl'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <SmartCampusLogo
              size="sm"
              tone="primary"
              subtitle="Student Union"
              className="[&_span:first-child]:transition-transform [&_span:first-child]:duration-200 group-hover:[&_span:first-child]:scale-105"
            />
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-1 text-[13px] lg:flex"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-1.5 font-medium text-[#52605C] transition-colors duration-150 hover:bg-[#F2F5F4] hover:text-[#0A0F0E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/student/report-issue"
            className="pressable hidden items-center gap-1 rounded-full border border-[#E4E7E6] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#0A0F0E] hover:border-[#B9C4C0] hover:bg-[#F4F6F5] sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
          >
            <span>Report Issue</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#52605C]" aria-hidden="true" />
          </Link>
          <Link
            href="/login"
            className="pressable rounded-full px-3.5 py-1.5 text-[12.5px] font-medium text-[#52605C] hover:bg-[#F2F5F4] hover:text-[#0A0F0E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="pressable rounded-full bg-[#0A0F0E] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            Join Portal
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="pressable inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E7E6] bg-white text-[#0A0F0E] hover:bg-[#F4F6F5] lg:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-px origin-left bg-[#0F6B5B]"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      )}

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            key="mobile-nav"
            aria-label="Mobile Navigation"
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: 'translateY(-6px) scale(0.98)' }
            }
            animate={
              reduceMotion
                ? { opacity: 1 }
                : { opacity: 1, transform: 'translateY(0px) scale(1)' }
            }
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: 'translateY(-4px) scale(0.98)' }
            }
            transition={{ duration: 0.18, ease: EASE_OUT }}
            style={{ transformOrigin: 'top center' }}
            className="border-t border-[#E4E7E6] bg-white px-4 py-3 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-[13.5px] font-medium text-[#37423F] hover:bg-[#F4F6F5] hover:text-[#0A0F0E]"
                >
                  {item.label}
                </a>
              ))}
              <Link
                href="/student/report-issue"
                onClick={() => setMobileMenuOpen(false)}
                className="pressable mt-1 rounded-lg bg-[#0A0F0E] px-3 py-2 text-center text-[13px] font-medium text-white"
              >
                Report a Campus Issue
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
