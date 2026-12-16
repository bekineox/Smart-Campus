'use client';

import Link from 'next/link';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_FOOTER_BLOCK = {
  eyebrow: 'Arba Minch University',
  headline: 'AMU Student Union',
  subheadline:
    'The official representative body of students at Arba Minch University, advocating for student welfare, community life, and shared governance.',
  body: 'Student Union Office, Main Campus · Arba Minch University · Arba Minch, Ethiopia',
  ctaLabel: 'union@amu.edu.et',
  ctaHref: 'mailto:union@amu.edu.et',
  secondaryCtaLabel: 'Serving Main, Chamo, Abaya, Kulfo, Sawla, and Nech Sar Campuses.',
  meta: {
    caption: '© 2026 Arba Minch University Student Union. All rights reserved.',
    items: [
      { id: 'soc-tg', title: 'Telegram', href: '/register' },
      { id: 'soc-ig', title: 'Instagram', href: '/register' },
      { id: 'soc-li', title: 'LinkedIn', href: '/register' },
    ],
  },
};

export function LandingFooter() {
  const footerBlock = useUnionBlock('site', 'footer', DEFAULT_FOOTER_BLOCK);
  const socialLinks = footerBlock.meta?.items ?? DEFAULT_FOOTER_BLOCK.meta.items;
  return (
    <footer className="border-t border-[#38485D] bg-[#0B1C30] text-[#F4F0E8]" aria-label="Footer">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-16 md:grid-cols-2 md:px-12 lg:grid-cols-12">
        {/* Brand & Description */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="flex items-center gap-4">
            <svg
              className="h-8 w-8 shrink-0 text-[#B98256]"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
            >
              <rect x="1" y="1" width="34" height="34" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M18 8L25 26H21.5L19.8 21.5H16.2L14.5 26H11L18 8ZM17.1 18.5H18.9L18 15.8L17.1 18.5Z"
                fill="currentColor"
              />
            </svg>
            <div>
              <p className="text-[16px] leading-6 font-semibold text-white">{footerBlock.headline}</p>
              <p className="text-[12px] leading-4 font-semibold uppercase tracking-[1.2px] text-[#B98256]">
                {footerBlock.eyebrow}
              </p>
            </div>
          </div>
          <p className="max-w-sm text-[14px] leading-[22px] text-[#F4F0E8]/80">
            {footerBlock.subheadline}
          </p>
        </div>

        {/* Navigation */}
        <div className="flex flex-col gap-2 lg:col-span-2">
          <h3 className="mb-1 text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#B98256]">
            Navigation
          </h3>
          <Link href="/" className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white">
            Home
          </Link>
          <Link href="/about" className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white">
            About the Union
          </Link>
          <Link
            href="/community/clubs"
            className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white"
          >
            Clubs &amp; Organizations
          </Link>
          <Link
            href="/community/academic-innovation"
            className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white"
          >
            Academic &amp; Innovation
          </Link>
          <Link
            href="/community/culture-arts-sports"
            className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white"
          >
            Culture, Arts &amp; Sports
          </Link>
          <Link
            href="/activities"
            className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white"
          >
            Events &amp; Activities
          </Link>
          <Link
            href="/activities/past"
            className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white"
          >
            Past Highlights
          </Link>
          <Link href="/news" className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white">
            News &amp; Notices
          </Link>
        </div>

        {/* Student Services */}
        <div className="flex flex-col gap-2 lg:col-span-3">
          <h3 className="mb-1 text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#B98256]">
            Student Services
          </h3>
          <Link
            href="/student/report-issue"
            className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white"
          >
            Report an Issue
          </Link>
          <Link
            href="/services/track-concerns"
            className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white"
          >
            Track Reported Concerns
          </Link>
          <Link
            href="/about#leadership"
            className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white"
          >
            Student Representatives
          </Link>
          <Link
            href="/services/scholarships-internships"
            className="text-[14px] leading-[22px] text-[#F4F0E8]/80 hover:text-white"
          >
            Scholarships &amp; Internships
          </Link>
        </div>

        {/* Contact & Social */}
        <div className="flex flex-col gap-2 lg:col-span-3">
          <h3 className="mb-1 text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#B98256]">
            Contact
          </h3>
          <p className="text-[14px] leading-[22px] text-[#F4F0E8]/80">
            {footerBlock.body}
          </p>
          <p className="text-[14px] leading-[22px] text-[#F4F0E8]/80">{footerBlock.ctaLabel}</p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            {socialLinks.map((soc) => (
              <Link
                key={soc.id}
                href={soc.href || '/register'}
                className="text-[14px] font-medium text-[#F4F0E8]/80 hover:text-[#B98256]"
              >
                {soc.title}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-[#38485D]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 sm:flex-row md:px-12">
          <p className="text-[14px] leading-[22px] text-[#F4F0E8]/70">
            {footerBlock.meta?.caption}
          </p>
          <p className="text-[14px] leading-[22px] text-[#F4F0E8]/70">
            {footerBlock.secondaryCtaLabel}
          </p>
        </div>
      </div>
    </footer>
  );
}
