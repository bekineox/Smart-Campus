'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';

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

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#D7E7DE] bg-white/95 backdrop-blur-md shadow-[0_1px_2px_0_rgba(5,31,32,0.04)]">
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
            className="ml-2 hidden items-center gap-5 text-[13.5px] lg:flex"
          >
            <a
              aria-current="page"
              href="#top"
              className="border-b-2 border-[#0F6B5B] py-2 font-semibold text-[#0F6B5B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
            >
              Home
            </a>
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-sm py-2 font-medium text-[#235347] transition-colors hover:text-[#051F20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/student/report-issue"
            className="hidden rounded-lg border border-[#D7E7DE] bg-[#F5F9F7] px-3 py-1.5 text-[12px] font-medium text-[#0F3D36] transition-colors hover:bg-[#DAF1DE] sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            Report Issue
          </Link>
          <Link
            href="/login"
            className="rounded-lg px-3 py-1.5 text-[12px] font-medium text-[#235347] transition-colors hover:bg-[#EAF4EE] hover:text-[#051F20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-[#0F6B5B] px-3.5 py-2 text-[12px] font-medium text-white shadow-xs transition-all hover:bg-[#0F3D36] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
          >
            Join Portal
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D7E7DE] text-[#235347] transition-colors hover:bg-[#EAF4EE] lg:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-[#D7E7DE] bg-white px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-[13.5px] font-medium text-[#235347] hover:bg-[#EAF4EE] hover:text-[#051F20]"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/student/report-issue"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-1 rounded-lg bg-[#DAF1DE] px-3 py-2 text-[13.5px] font-semibold text-[#0F3D36]"
            >
              Report a Campus Issue
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
