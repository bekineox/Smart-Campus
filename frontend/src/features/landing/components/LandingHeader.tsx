'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { Menu, Search, X } from 'lucide-react';
import { EASE_OUT } from '@/features/landing/union-data';
import { NavDropdownMenu } from '@/features/landing/components/NavDropdownMenu';
import { useUnionBlock } from '@/features/landing/useUnionContent';

const DEFAULT_HEADER_BLOCK = {
  eyebrow: 'Arba Minch University',
  headline: 'AMU Student Union',
  meta: {
    bannerEnabled: false,
    bannerText: 'Campus Care Portal & Student Club Membership are open across all six AMU campuses.',
    bannerHref: '/community/clubs',
  },
};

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
  const headerBlock = useUnionBlock('site', 'header', DEFAULT_HEADER_BLOCK);
  const isCommunityActive = isAcademic || isClubs || isCulture;
  const isServicesActive = isReportService || isTrackService || isScholarshipsService;
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'community' | 'services' | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const closeDropdownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpenedRef = useRef<{ menu: 'community' | 'services'; at: number } | null>(null);

  const clearCloseTimer = () => {
    if (closeDropdownTimerRef.current) {
      clearTimeout(closeDropdownTimerRef.current);
      closeDropdownTimerRef.current = null;
    }
  };

  const openMenuOnHover = (menu: 'community' | 'services') => {
    clearCloseTimer();
    setOpenDropdown((prev) => {
      if (prev !== menu) {
        hoverOpenedRef.current = { menu, at: Date.now() };
      }
      return menu;
    });
  };

  const scheduleMenuClose = (menu: 'community' | 'services') => {
    clearCloseTimer();
    closeDropdownTimerRef.current = setTimeout(() => {
      setOpenDropdown((prev) => (prev === menu ? null : prev));
    }, 140);
  };

  const toggleMenuOnClick = (menu: 'community' | 'services') => {
    clearCloseTimer();
    const recentHover = hoverOpenedRef.current;
    if (
      openDropdown === menu &&
      recentHover?.menu === menu &&
      Date.now() - recentHover.at < 350
    ) {
      hoverOpenedRef.current = null;
      return;
    }
    hoverOpenedRef.current = null;
    setOpenDropdown((prev) => (prev === menu ? null : menu));
  };

  useEffect(() => {
    return () => clearCloseTimer();
  }, []);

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
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,box-shadow] duration-300 ease-[var(--ease-out)] ${
          scrolled || searchOpen || openDropdown
            ? 'border-b border-[#38485D] bg-[#142438]/95 shadow-md backdrop-blur-md text-white'
            : 'bg-transparent text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]'
        }`}
      >
        {headerBlock.meta?.bannerEnabled && headerBlock.meta?.bannerText && (
          <div className="bg-[#B98256] px-4 py-1.5 text-center text-[12px] font-semibold tracking-[0.3px] text-[#142438]">
            <Link
              href={headerBlock.meta.bannerHref || '/'}
              className="underline decoration-[#142438]/50 underline-offset-4 hover:decoration-[#142438]"
            >
              {headerBlock.meta.bannerText}
            </Link>
          </div>
        )}
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6 md:px-12">
          {/* Brand */}
          <Link
            href={isHome ? '#home' : '/'}
            className="flex items-center gap-4 rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
          >
            <AmuUnionMonogram className="h-9 w-9 shrink-0 text-[#B98256]" />
            <div className="flex flex-col">
              <span className="text-[16px] leading-6 font-semibold tracking-tight text-white">
                {headerBlock.headline}
              </span>
              <span className="text-[11px] leading-4 font-semibold uppercase tracking-[0.12em] text-[#F4F0E8]/80">
                {headerBlock.eyebrow}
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

            {/* Dropdown: Community */}
            <NavDropdownMenu
              id="nav-community-menu"
              label="Community"
              isOpen={openDropdown === 'community'}
              isSectionActive={isCommunityActive}
              widthClassName="w-60"
              reduceMotion={reduceMotion}
              items={[
                { label: 'Clubs & Organizations', href: '/community/clubs', isActive: isClubs },
                {
                  label: 'Academic & Innovation',
                  href: '/community/academic-innovation',
                  isActive: isAcademic,
                },
                {
                  label: 'Culture, Arts & Sports',
                  href: '/community/culture-arts-sports',
                  isActive: isCulture,
                },
              ]}
              onHoverEnter={() => openMenuOnHover('community')}
              onHoverLeave={() => scheduleMenuClose('community')}
              onTriggerClick={() => toggleMenuOnClick('community')}
              onItemSelect={() => {
                clearCloseTimer();
                setOpenDropdown(null);
              }}
              onContainerBlur={(relatedTarget) => {
                if (relatedTarget && !headerRef.current?.contains(relatedTarget as Node)) {
                  setOpenDropdown(null);
                }
              }}
            />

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
            <NavDropdownMenu
              id="nav-services-menu"
              label="Student Services"
              isOpen={openDropdown === 'services'}
              isSectionActive={isServicesActive}
              widthClassName="w-64"
              reduceMotion={reduceMotion}
              items={[
                {
                  label: 'Report a Campus Issue',
                  href: '/services/report-issue',
                  isActive: isReportService,
                },
                {
                  label: 'Track Reported Concerns',
                  href: '/services/track-concerns',
                  isActive: isTrackService,
                },
                {
                  label: 'Scholarships & Internships',
                  href: '/services/scholarships-internships',
                  isActive: isScholarshipsService,
                },
              ]}
              onHoverEnter={() => openMenuOnHover('services')}
              onHoverLeave={() => scheduleMenuClose('services')}
              onTriggerClick={() => toggleMenuOnClick('services')}
              onItemSelect={() => {
                clearCloseTimer();
                setOpenDropdown(null);
              }}
              onContainerBlur={(relatedTarget) => {
                if (relatedTarget && !headerRef.current?.contains(relatedTarget as Node)) {
                  setOpenDropdown(null);
                }
              }}
            />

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
      {/* Reading Progress Hairline (GPU scaleX) */}
        {!reduceMotion && scrolled && (
          <motion.div
            aria-hidden="true"
            style={{ scaleX: smoothProgress, transformOrigin: 'left' }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-[#B98256]/80"
          />
        )}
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
                <Link
                  href="/about"
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`py-2 text-[18px] hover:text-[#B98256] ${
                    isAbout ? 'text-[#B98256]' : 'text-[#F4F0E8]'
                  }`}
                >
                  About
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
