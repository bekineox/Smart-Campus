'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';
import { EASE_OUT } from '@/features/landing/union-data';

const NAV_LINKS = [
  { label: 'Campus Pulse', href: '#campus-pulse' },
  { label: 'Events', href: '#events' },
  { label: 'Clubs', href: '#clubs' },
  { label: 'Student Voice', href: '#student-voice' },
  { label: 'Campus Care', href: '#campus-care' },
  { label: 'Union Reps', href: '#union-reps' },
];

export function LandingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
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
      className={`sticky top-0 z-50 w-full border-b transition-[background-color,border-color,box-shadow] duration-200 ${
        scrolled
          ? 'border-[#D7E7DE] bg-white/90 shadow-[0_4px_20px_rgba(5,31,32,0.05)] backdrop-blur-md'
          : 'border-[#D7E7DE]/70 bg-[#F5F9F7]/85 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <SmartCampusLogo
              size="md"
              tone="primary"
              subtitle="Student Union Hub"
              className="[&_span:first-child]:transition-transform [&_span:first-child]:duration-200 group-hover:[&_span:first-child]:scale-105"
            />
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="ml-2 hidden items-center gap-1 text-[13.5px] lg:flex"
          >
            <a
              aria-current="page"
              href="#top"
              className="rounded-lg bg-[#DAF1DE]/70 px-3 py-1.5 font-semibold text-[#0F3D36] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
            >
              Home
            </a>
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative rounded-lg px-3 py-1.5 font-medium text-[#235347] transition-colors duration-150 hover:bg-[#EAF4EE]/80 hover:text-[#051F20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/student/report-issue"
            className="pressable hidden items-center gap-1 rounded-lg border border-[#D7E7DE] bg-white px-3 py-1.5 text-[12px] font-medium text-[#0F3D36] hover:border-[#8EB69B] hover:bg-[#DAF1DE]/60 sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            <span>Report Issue</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />
          </Link>
          <Link
            href="/login"
            className="pressable rounded-lg px-3 py-1.5 text-[12px] font-medium text-[#235347] hover:bg-[#EAF4EE] hover:text-[#051F20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="pressable rounded-lg bg-[#0F6B5B] px-3.5 py-2 text-[12px] font-semibold text-white shadow-xs hover:bg-[#0F3D36] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            Join Portal
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="pressable inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D7E7DE] bg-white text-[#235347] hover:bg-[#EAF4EE] lg:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Scroll progress indicator (GPU scaleX, hidden for reduced motion) */}
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left bg-[#0F6B5B]/80"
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
            className="border-t border-[#D7E7DE] bg-white px-4 py-3 shadow-card lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-[13.5px] font-medium text-[#235347] transition-colors hover:bg-[#EAF4EE] hover:text-[#051F20]"
                >
                  {item.label}
                </a>
              ))}
              <Link
                href="/student/report-issue"
                onClick={() => setMobileMenuOpen(false)}
                className="pressable mt-1 rounded-lg bg-[#DAF1DE] px-3 py-2 text-[13.5px] font-semibold text-[#0F3D36]"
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
