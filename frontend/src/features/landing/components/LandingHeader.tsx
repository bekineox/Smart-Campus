'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import { EASE_OUT } from '@/features/landing/union-data';

function AmuUnionMonogram({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="34" height="34" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M18 8L25 26H21.5L19.8 21.5H16.2L14.5 26H11L18 8ZM17.1 18.5H18.9L18 15.8L17.1 18.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

const SEARCH_QUICK_LINKS = [
  { label: 'Clubs & Organizations', href: '/community/clubs', keywords: 'club community society tech culture sports' },
  {
    label: 'Academic & Innovation',
    href: '/community/academic-innovation',
    keywords: 'academic innovation cs robotics engineering research startup lab',
  },
  {
    label: 'Culture, Arts & Sports',
    href: '/community/culture-arts-sports',
    keywords: 'culture arts sports music dance theatre photography athletics football basketball',
  },
  {
    label: 'Report a Campus Issue',
    href: '/student/report-issue',
    keywords: 'issue report dorm water campus care',
  },
  {
    label: 'Track Reported Concerns',
    href: '/services/track-concerns',
    keywords: 'track concerns status ticket progress care advisories',
  },
  {
    label: 'Scholarships & Internships',
    href: '/services/scholarships-internships',
    keywords: 'scholarship internship competition volunteer grant funding fellowship',
  },
  {
    label: 'Events & Activities',
    href: '/activities',
    keywords: 'event festival hackathon athletics town hall calendar register',
  },
  {
    label: 'Past Activities & Highlights',
    href: '/activities/past',
    keywords: 'past highlights archive gallery memories photos',
  },
  { label: 'News & Official Notices', href: '/news', keywords: 'news dispatch library notice grant dining' },
];

interface LandingHeaderProps {
  activePage?:
    | 'home'
    | 'about'
    | 'community-academic'
    | 'community-clubs'
    | 'community-culture'
    | 'activities'
    | 'services-report'
    | 'services-track'
    | 'services-scholarships'
    | 'news';
}

export function LandingHeader({ activePage = 'home' }: LandingHeaderProps) {
  const isHome = activePage === 'home';
  const isAbout = activePage === 'about';
  const isAcademic = activePage === 'community-academic';
  const isClubs = activePage === 'community-clubs';
  const isCulture = activePage === 'community-culture';
  const isActivities = activePage === 'activities';
  const isReportService = activePage === 'services-report';
  const isTrackService = activePage === 'services-track';
  const isScholarshipsService = activePage === 'services-scholarships';
  const isNews = activePage === 'news';
  const isCommunityActive = isAcademic || isClubs || isCulture;
  const isServicesActive = isReportService || isTrackService || isScholarshipsService;
  const reduceMotion = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'community' | 'services' | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setSearchOpen(false);
        setMobileDrawerOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const filteredQuickLinks = searchQuery.trim()
    ? SEARCH_QUICK_LINKS.filter(
        (item) =>
          item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
          item.keywords.includes(searchQuery.trim().toLowerCase())
      )
    : [];

  return (
    <>
      <header
        ref={headerRef}
        id="site-header"
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ease-[var(--ease-out)] ${
          scrolled || searchOpen || openDropdown
            ? 'border-b border-[#38485D] bg-[#142438]/95 backdrop-blur-md text-white'
            : 'bg-transparent text-white'
        }`}
      >
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6 md:px-12">
          {/* Brand */}
          <Link
            href={isHome ? '#home' : '/'}
            className="flex items-center gap-4 rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
          >
            <AmuUnionMonogram className="h-9 w-9 shrink-0 text-[#B98256]" />
            <div className="flex flex-col">
              <span className="text-[16px] leading-6 font-semibold tracking-tight text-white">
                AMU Student Union
              </span>
              <span className="text-[11px] leading-4 font-semibold uppercase tracking-[0.12em] text-[#F4F0E8]/80">
                Arba Minch University
              </span>
            </div>
          </Link>

          {/* Center Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-7 lg:flex">
            <Link
              href={isHome ? '#home' : '/'}
              aria-current={isHome ? 'page' : undefined}
              className="text-[14px] leading-5 font-medium tracking-[0.2px] text-white transition-colors duration-150 hover:text-[#B98256]"
            >
              Home
            </Link>
            <Link
              href="/about"
              aria-current={isAbout ? 'page' : undefined}
              className={`text-[14px] leading-5 font-medium tracking-[0.2px] transition-colors duration-150 hover:text-[#B98256] ${
                isAbout
                  ? 'text-[#B98256] underline decoration-[#B98256] underline-offset-8'
                  : 'text-white'
              }`}
            >
              About
            </Link>

            {/* Dropdown: Community */}
            <div className="relative">
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={openDropdown === 'community'}
                aria-controls="nav-community-menu"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenDropdown((prev) => (prev === 'community' ? null : 'community'));
                }}
                className={`inline-flex items-center gap-1 rounded-[2px] text-[14px] leading-5 font-medium tracking-[0.2px] transition-colors duration-150 hover:text-[#B98256] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                  isCommunityActive
                    ? 'text-[#B98256] underline decoration-[#B98256] underline-offset-8'
                    : 'text-white'
                }`}
              >
                <span>Community</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-150 ${
                    openDropdown === 'community' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {openDropdown === 'community' && (
                  <motion.ul
                    id="nav-community-menu"
                    role="menu"
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: 'scale(0.95) translateY(-4px)' }
                    }
                    animate={{ opacity: 1, transform: 'scale(1) translateY(0px)' }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: 'scale(0.96) translateY(-4px)' }
                    }
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    style={{ transformOrigin: 'top left' }}
                    className="absolute left-0 z-50 mt-4 w-60 rounded-[2px] border border-[#E6E2DA] bg-white py-2 text-[#142438] shadow-lg"
                  >
                    <li role="menuitem">
                      <Link
                        href="/community/clubs"
                        aria-current={isClubs ? 'page' : undefined}
                        onClick={() => setOpenDropdown(null)}
                        className={`block px-4 py-2 text-[14px] transition-colors duration-150 hover:bg-[#F4F0E8] ${
                          isClubs ? 'bg-[#F4F0E8] font-semibold text-[#83542C]' : 'text-[#142438]'
                        }`}
                      >
                        Clubs &amp; Organizations
                      </Link>
                    </li>
                    <li role="menuitem">
                      <Link
                        href="/community/academic-innovation"
                        aria-current={isAcademic ? 'page' : undefined}
                        onClick={() => setOpenDropdown(null)}
                        className={`block px-4 py-2 text-[14px] transition-colors duration-150 hover:bg-[#F4F0E8] ${
                          isAcademic ? 'bg-[#F4F0E8] font-semibold text-[#83542C]' : 'text-[#142438]'
                        }`}
                      >
                        Academic &amp; Innovation
                      </Link>
                    </li>
                    <li role="menuitem">
                      <Link
                        href="/community/culture-arts-sports"
                        aria-current={isCulture ? 'page' : undefined}
                        onClick={() => setOpenDropdown(null)}
                        className={`block px-4 py-2 text-[14px] transition-colors duration-150 hover:bg-[#F4F0E8] ${
                          isCulture ? 'bg-[#F4F0E8] font-semibold text-[#83542C]' : 'text-[#142438]'
                        }`}
                      >
                        Culture, Arts &amp; Sports
                      </Link>
                    </li>
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            <Link
              href="/activities"
              aria-current={isActivities ? 'page' : undefined}
              className={`text-[14px] leading-5 font-medium tracking-[0.2px] transition-colors duration-150 hover:text-[#B98256] ${
                isActivities
                  ? 'text-[#B98256] underline decoration-[#B98256] underline-offset-8'
                  : 'text-white'
              }`}
            >
              Activities
            </Link>

            {/* Dropdown: Student Services */}
            <div className="relative">
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={openDropdown === 'services'}
                aria-controls="nav-services-menu"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenDropdown((prev) => (prev === 'services' ? null : 'services'));
                }}
                className={`inline-flex items-center gap-1 rounded-[2px] text-[14px] leading-5 font-medium tracking-[0.2px] transition-colors duration-150 hover:text-[#B98256] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                  isServicesActive
                    ? 'text-[#B98256] underline decoration-[#B98256] underline-offset-8'
                    : 'text-white'
                }`}
              >
                <span>Student Services</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-150 ${
                    openDropdown === 'services' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {openDropdown === 'services' && (
                  <motion.ul
                    id="nav-services-menu"
                    role="menu"
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: 'scale(0.95) translateY(-4px)' }
                    }
                    animate={{ opacity: 1, transform: 'scale(1) translateY(0px)' }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, transform: 'scale(0.96) translateY(-4px)' }
                    }
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    style={{ transformOrigin: 'top left' }}
                    className="absolute left-0 z-50 mt-4 w-64 rounded-[2px] border border-[#E6E2DA] bg-white py-2 text-[#142438] shadow-lg"
                  >
                    <li role="menuitem">
                      <Link
                        href="/services/report-issue"
                        aria-current={isReportService ? 'page' : undefined}
                        onClick={() => setOpenDropdown(null)}
                        className={`block px-4 py-2 text-[14px] transition-colors duration-150 hover:bg-[#F4F0E8] ${
                          isReportService ? 'bg-[#F4F0E8] font-semibold text-[#83542C]' : 'text-[#142438]'
                        }`}
                      >
                        Report a Campus Issue
                      </Link>
                    </li>
                    <li role="menuitem">
                      <Link
                        href="/services/track-concerns"
                        aria-current={isTrackService ? 'page' : undefined}
                        onClick={() => setOpenDropdown(null)}
                        className={`block px-4 py-2 text-[14px] transition-colors duration-150 hover:bg-[#F4F0E8] ${
                          isTrackService ? 'bg-[#F4F0E8] font-semibold text-[#83542C]' : 'text-[#142438]'
                        }`}
                      >
                        Track Reported Concerns
                      </Link>
                    </li>
                    <li role="menuitem">
                      <Link
                        href="/services/scholarships-internships"
                        aria-current={isScholarshipsService ? 'page' : undefined}
                        onClick={() => setOpenDropdown(null)}
                        className={`block px-4 py-2 text-[14px] transition-colors duration-150 hover:bg-[#F4F0E8] ${
                          isScholarshipsService
                            ? 'bg-[#F4F0E8] font-semibold text-[#83542C]'
                            : 'text-[#142438]'
                        }`}
                      >
                        Scholarships &amp; Internships
                      </Link>
                    </li>
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            <Link
              href="/news"
              aria-current={isNews ? 'page' : undefined}
              className={`text-[14px] leading-5 font-medium tracking-[0.2px] transition-colors duration-150 hover:text-[#B98256] ${
                isNews
                  ? 'text-[#B98256] underline decoration-[#B98256] underline-offset-8'
                  : 'text-white'
              }`}
            >
              News
            </Link>
          </nav>

          {/* Right: Search + Sign in + Join CTA + Mobile Trigger */}
          <div className="flex items-center gap-2 md:gap-3">
            <button
              id="search-toggle"
              type="button"
              aria-label="Search portal"
              aria-expanded={searchOpen}
              aria-controls="header-search-bar"
              onClick={() => setSearchOpen((prev) => !prev)}
              className="pressable inline-flex h-10 w-10 items-center justify-center rounded-[2px] text-white transition-colors duration-150 hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              href="/login"
              className="hidden px-3 py-2 text-[14px] font-medium text-[#F4F0E8] transition-colors duration-150 hover:text-[#B98256] sm:inline-flex"
            >
              Sign in
            </Link>

            <Link
              href="/register"
              className="pressable hidden items-center justify-center rounded-[2px] bg-[#B98256] px-5 py-2 text-[14px] font-medium tracking-[0.2px] text-[#142438] transition-colors duration-150 hover:bg-[#83542C] hover:text-white sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              Join the Union
            </Link>

            <button
              id="mobile-menu-open"
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileDrawerOpen}
              onClick={() => setMobileDrawerOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] text-white hover:bg-white/10 lg:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              id="header-search-bar"
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'translateY(-6px)' }
              }
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'translateY(-4px)' }
              }
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="border-t border-[#38485D] bg-[#142438]"
            >
              <div className="mx-auto max-w-7xl px-6 py-4 md:px-12">
                <div className="flex items-center gap-4">
                  <Search className="h-5 w-5 shrink-0 text-[#B98256]" aria-hidden="true" />
                  <label htmlFor="portal-search-input" className="sr-only">
                    Search clubs, events, or student services
                  </label>
                  <input
                    ref={searchInputRef}
                    id="portal-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search clubs, campus events, official notices, or student services..."
                    className="w-full border-0 bg-transparent text-[16px] text-white placeholder:text-[#F4F0E8]/60 focus:outline-none focus:ring-0"
                  />
                  <button
                    id="search-close"
                    type="button"
                    aria-label="Close search"
                    onClick={() => setSearchOpen(false)}
                    className="p-1 text-[#F4F0E8] transition-colors hover:text-[#B98256] cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {filteredQuickLinks.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[#38485D] pt-3">
                    {filteredQuickLinks.map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setSearchOpen(false)}
                        className="rounded-[2px] border border-[#38485D] bg-[#223146] px-3 py-1.5 text-[13px] text-[#F4F0E8] transition-colors hover:border-[#B98256] hover:text-[#B98256]"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-labelledby="mobile-drawer-title">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-[#0B1C30]/75 backdrop-blur-xs"
            />
            <motion.aside
              initial={reduceMotion ? { opacity: 0 } : { transform: 'translateX(-100%)' }}
              animate={{ opacity: 1, transform: 'translateX(0%)' }}
              exit={reduceMotion ? { opacity: 0 } : { transform: 'translateX(-100%)' }}
              transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              className="relative z-10 flex h-full w-80 max-w-full flex-col border-r border-[#38485D] bg-[#142438] p-6 text-white"
            >
              <div className="mb-8 flex items-center justify-between border-b border-[#38485D] pb-4">
                <h2 id="mobile-drawer-title" className="text-[16px] font-semibold text-white">
                  AMU Student Union
                </h2>
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] text-[#F4F0E8] hover:text-[#B98256] cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
                <Link
                  href={isHome ? '#home' : '/'}
                  onClick={() => setMobileDrawerOpen(false)}
                  className="py-2 text-[18px] text-[#F4F0E8] hover:text-[#B98256]"
                >
                  Home
                </Link>
                <Link
                  href="/about"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-2 text-[18px] hover:text-[#B98256] ${
                    isAbout ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  About
                </Link>
                <span className="pt-2 text-[11px] font-semibold uppercase tracking-[1.2px] text-[#B98256]">
                  Community
                </span>
                <Link
                  href="/community/clubs"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-1 pl-3 text-[15px] hover:text-[#B98256] ${
                    isClubs ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  Clubs &amp; Organizations
                </Link>
                <Link
                  href="/community/academic-innovation"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-1 pl-3 text-[15px] hover:text-[#B98256] ${
                    isAcademic ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  Academic &amp; Innovation
                </Link>
                <Link
                  href="/community/culture-arts-sports"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-1 pl-3 text-[15px] hover:text-[#B98256] ${
                    isCulture ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  Culture, Arts &amp; Sports
                </Link>
                <Link
                  href="/activities"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-2 text-[18px] hover:text-[#B98256] ${
                    isActivities ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  Activities &amp; Events
                </Link>
                <Link
                  href="/activities/past"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="py-1 pl-3 text-[15px] text-[#F4F0E8] hover:text-[#B98256]"
                >
                  Past Highlights
                </Link>
                <span className="pt-2 text-[11px] font-semibold uppercase tracking-[1.2px] text-[#B98256]">
                  Student Services
                </span>
                <Link
                  href="/services/report-issue"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-1 pl-3 text-[15px] hover:text-[#B98256] ${
                    isReportService ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  Report a Campus Issue
                </Link>
                <Link
                  href="/services/track-concerns"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-1 pl-3 text-[15px] hover:text-[#B98256] ${
                    isTrackService ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  Track Reported Concerns
                </Link>
                <Link
                  href="/services/scholarships-internships"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-1 pl-3 text-[15px] hover:text-[#B98256] ${
                    isScholarshipsService ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  Scholarships &amp; Internships
                </Link>
                <Link
                  href="/news"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-2 text-[18px] hover:text-[#B98256] ${
                    isNews ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  News
                </Link>
                <div className="mt-4 space-y-2.5 border-t border-[#38485D] pt-6">
                  <Link
                    href="/register"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="inline-flex w-full items-center justify-center rounded-[2px] bg-[#B98256] px-6 py-3 text-[14px] font-medium text-[#142438]"
                  >
                    Join the Union
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="inline-flex w-full items-center justify-center rounded-[2px] border border-[#38485D] px-6 py-2.5 text-[14px] font-medium text-[#F4F0E8]"
                  >
                    Sign in to Student Portal
                  </Link>
                </div>
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
