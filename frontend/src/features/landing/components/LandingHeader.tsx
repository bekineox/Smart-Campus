'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  History,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Megaphone,
  Menu,
  Music2,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import { EASE_OUT, MOTION_DURATION } from '@/features/landing/union-data';
import { NavDropdownMenu } from '@/features/landing/components/NavDropdownMenu';
import { useLandingAuthSession } from '@/features/landing/useLandingAuthSession';
import { useUnionBlock, useUnionContent } from '@/features/landing/useUnionContent';
import { logout } from '@/lib/api';
import {
  ModalClose,
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui/modal';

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
    <span
      className={`inline-flex items-center justify-center rounded-lg border border-[#B98256]/60 bg-[#0B1C30]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] ${className ?? 'h-9 w-9'}`}
      aria-hidden="true"
    >
      <svg className="h-5 w-5 text-[#E5B88E]" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3L19 21H15.5L13.8 16.5H10.2L8.5 21H5L12 3ZM11.1 13.5H12.9L12 10.8L11.1 13.5Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

interface SearchResultItem {
  label: string;
  category: string;
  href: string;
  keywords: string;
}

const SEARCH_QUICK_LINKS: readonly SearchResultItem[] = [
  {
    label: 'Clubs & Organizations',
    category: 'Community',
    href: '/community/clubs',
    keywords: 'club community society tech culture sports',
  },
  {
    label: 'Academic & Innovation',
    category: 'Community',
    href: '/community/academic-innovation',
    keywords: 'academic innovation cs robotics engineering research startup lab',
  },
  {
    label: 'Culture, Arts & Sports',
    category: 'Community',
    href: '/community/culture-arts-sports',
    keywords: 'culture arts sports music dance theatre photography athletics football basketball',
  },
  {
    label: 'Report a Campus Issue',
    category: 'Student Services',
    href: '/services/report-issue',
    keywords: 'issue report dorm water power wifi campus care',
  },
  {
    label: 'Track Reported Concerns',
    category: 'Student Services',
    href: '/services/track-concerns',
    keywords: 'track concerns status ticket progress care advisories',
  },
  {
    label: 'Scholarships & Internships',
    category: 'Student Services',
    href: '/services/scholarships-internships',
    keywords: 'scholarship internship competition volunteer grant funding fellowship',
  },
  {
    label: 'Events & Activities',
    category: 'Activities',
    href: '/activities',
    keywords: 'event festival hackathon athletics town hall calendar register',
  },
  {
    label: 'Past Activities & Highlights',
    category: 'Activities',
    href: '/activities/past',
    keywords: 'past highlights archive gallery memories photos',
  },
  {
    label: 'News & Official Notices',
    category: 'News',
    href: '/news',
    keywords: 'news dispatch library notice grant dining',
  },
];

type DropdownMenuKey = 'community' | 'activities' | 'services';

interface LandingHeaderProps {
  activePage?:
    | 'home'
    | 'about'
    | 'community-academic'
    | 'community-clubs'
    | 'community-culture'
    | 'activities'
    | 'activities-past'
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
  const isActivitiesPast = activePage === 'activities-past';
  const isReportService = activePage === 'services-report';
  const isTrackService = activePage === 'services-track';
  const isScholarshipsService = activePage === 'services-scholarships';
  const isNews = activePage === 'news';
  const headerBlock = useUnionBlock('site', 'header', DEFAULT_HEADER_BLOCK);
  const { clubs: liveClubs, activities: liveActivities, news: liveNews, opportunities: liveOpportunities } =
    useUnionContent();
  const isCommunityActive = isAcademic || isClubs || isCulture;
  const isActivitiesActive = isActivities || isActivitiesPast;
  const isServicesActive = isReportService || isTrackService || isScholarshipsService;
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<DropdownMenuKey | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const closeDropdownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpenedRef = useRef<{ menu: DropdownMenuKey; at: number } | null>(null);
  const { user, isAuthenticated, dashboardHref, profileHref, roleLabel } = useLandingAuthSession();

  const userInitials =
    (user?.name || user?.email || 'U')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'U';
  const shortUserName = user?.name?.trim().split(/\s+/)[0] || 'Account';

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setAccountMenuOpen(false);
    setMobileDrawerOpen(false);
    try {
      await logout({ redirectToLogin: false });
    } finally {
      setIsSigningOut(false);
    }
  };

  const clearCloseTimer = () => {
    if (closeDropdownTimerRef.current) {
      clearTimeout(closeDropdownTimerRef.current);
      closeDropdownTimerRef.current = null;
    }
  };

  const openMenuOnHover = (menu: DropdownMenuKey) => {
    clearCloseTimer();
    setOpenDropdown((prev) => {
      if (prev !== menu) {
        hoverOpenedRef.current = { menu, at: Date.now() };
      }
      return menu;
    });
  };

  const scheduleMenuClose = (menu: DropdownMenuKey) => {
    clearCloseTimer();
    closeDropdownTimerRef.current = setTimeout(() => {
      setOpenDropdown((prev) => (prev === menu ? null : prev));
    }, 140);
  };

  const toggleMenuOnClick = (menu: DropdownMenuKey) => {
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
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpenDropdown(null);
        setAccountMenuOpen(false);
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setAccountMenuOpen(false);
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

  const searchableItems = useMemo<SearchResultItem[]>(() => {
    const dynamic: SearchResultItem[] = [
      ...liveClubs.map((club) => ({
        label: club.name,
        category: 'Club',
        href: `/community/clubs?q=${encodeURIComponent(club.name)}`,
        keywords: `${club.category} ${club.department} ${club.description}`.toLowerCase(),
      })),
      ...liveActivities.map((act) => ({
        label: act.title,
        category: 'Event',
        href: `/activities/${act.slug}`,
        keywords: `${act.category} ${act.venue} ${act.summary}`.toLowerCase(),
      })),
      ...liveNews.map((item) => ({
        label: item.title,
        category: 'News',
        href: `/news/${item.slug}`,
        keywords: `${item.category} ${item.authorUnit} ${item.summary}`.toLowerCase(),
      })),
      ...liveOpportunities.map((opp) => ({
        label: opp.title,
        category: 'Opportunity',
        href: `/services/scholarships-internships?q=${encodeURIComponent(opp.title)}`,
        keywords: `${opp.category} ${opp.sponsor} ${opp.summary}`.toLowerCase(),
      })),
    ];
    return [...SEARCH_QUICK_LINKS, ...dynamic];
  }, [liveClubs, liveActivities, liveNews, liveOpportunities]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredQuickLinks = useMemo(() => {
    if (!normalizedQuery) return [];
    return searchableItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(normalizedQuery) ||
          item.category.toLowerCase().includes(normalizedQuery) ||
          item.keywords.includes(normalizedQuery)
      )
      .slice(0, 8);
  }, [normalizedQuery, searchableItems]);

  const suggestedLinks = SEARCH_QUICK_LINKS.slice(0, 5);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && filteredQuickLinks.length > 0) {
      e.preventDefault();
      const target = filteredQuickLinks[0].href;
      setSearchOpen(false);
      if (typeof window !== 'undefined') {
        window.location.assign(target);
      }
    }
  };

  return (
    <>
      <header
        ref={headerRef}
        id="site-header"
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,box-shadow] duration-200 ease-[var(--ease-fluent)] ${
          scrolled || searchOpen || openDropdown
            ? 'border-b border-[#38485D]/90 bg-[#0E1D30]/92 text-white shadow-[0_14px_36px_rgba(7,19,34,0.38),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl backdrop-saturate-150'
            : 'border-b border-white/10 bg-[#071322]/32 text-white backdrop-blur-md backdrop-saturate-125'
        }`}
      >
        {headerBlock.meta?.bannerEnabled && headerBlock.meta?.bannerText && (
          <div className="bg-[#B98256] px-4 py-1.5 text-center text-[12px] font-semibold tracking-[0.2px] text-[#0E1D30]">
            <Link
              href={headerBlock.meta.bannerHref || '/'}
              className="underline decoration-[#0E1D30]/45 underline-offset-4 hover:decoration-[#0E1D30]"
            >
              {headerBlock.meta.bannerText}
            </Link>
          </div>
        )}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6 md:px-10">
          <Link
            href={isHome ? '#home' : '/'}
            className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
          >
            <AmuUnionMonogram className="h-9 w-9 shrink-0" />
            <div className="flex flex-col">
              <span className="text-[15px] leading-5 font-semibold tracking-[-0.01em] text-white">
                {headerBlock.headline}
              </span>
              <span className="text-[10.5px] leading-3.5 font-semibold uppercase tracking-[0.14em] text-[#F4F0E8]/75">
                {headerBlock.eyebrow}
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 lg:flex">
            <Link
              href={isHome ? '#home' : '/'}
              aria-current={isHome ? 'page' : undefined}
              className={`relative py-1.5 text-[13.5px] font-medium transition-colors duration-150 hover:text-[#E5B88E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                isHome ? 'text-white' : 'text-white/95'
              }`}
            >
              Home
              {isHome && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#B98256]"
                />
              )}
            </Link>

            <NavDropdownMenu
              id="nav-community-menu"
              label="Community"
              isOpen={openDropdown === 'community'}
              isSectionActive={isCommunityActive}
              widthClassName="w-72"
              reduceMotion={reduceMotion}
              items={[
                {
                  label: 'Clubs & Organizations',
                  description: 'Explore chartered societies and join.',
                  icon: Users,
                  href: '/community/clubs',
                  isActive: isClubs,
                },
                {
                  label: 'Academic & Innovation',
                  description: 'Labs, robotics, startups & research.',
                  icon: Lightbulb,
                  href: '/community/academic-innovation',
                  isActive: isAcademic,
                },
                {
                  label: 'Culture, Arts & Sports',
                  description: 'Heritage groups, music & athletics.',
                  icon: Music2,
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

            <NavDropdownMenu
              id="nav-activities-menu"
              label="Activities"
              isOpen={openDropdown === 'activities'}
              isSectionActive={isActivitiesActive}
              widthClassName="w-68"
              reduceMotion={reduceMotion}
              items={[
                {
                  label: 'Events & Calendar',
                  description: 'Upcoming festivals, talks & schedule.',
                  icon: CalendarDays,
                  href: '/activities',
                  isActive: isActivities,
                },
                {
                  label: 'Past Highlights',
                  description: 'Archive, outcomes & photo gallery.',
                  icon: History,
                  href: '/activities/past',
                  isActive: isActivitiesPast,
                },
              ]}
              onHoverEnter={() => openMenuOnHover('activities')}
              onHoverLeave={() => scheduleMenuClose('activities')}
              onTriggerClick={() => toggleMenuOnClick('activities')}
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

            <NavDropdownMenu
              id="nav-services-menu"
              label="Student Services"
              isOpen={openDropdown === 'services'}
              isSectionActive={isServicesActive}
              widthClassName="w-76"
              reduceMotion={reduceMotion}
              items={[
                {
                  label: 'Report a Campus Issue',
                  description: 'Route water, power, ICT or safety fixes.',
                  icon: Megaphone,
                  href: '/services/report-issue',
                  isActive: isReportService,
                },
                {
                  label: 'Track Reported Concerns',
                  description: 'Live SLA progress & transparency log.',
                  icon: ClipboardCheck,
                  href: '/services/track-concerns',
                  isActive: isTrackService,
                },
                {
                  label: 'Scholarships & Internships',
                  description: 'Funding, placements & endorsements.',
                  icon: Award,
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
              className={`relative py-1.5 text-[13.5px] font-medium transition-colors duration-150 hover:text-[#E5B88E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                isNews ? 'text-white' : 'text-white/95'
              }`}
            >
              News
              {isNews && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#B98256]"
                />
              )}
            </Link>
            <Link
              href="/about"
              aria-current={isAbout ? 'page' : undefined}
              className={`relative py-1.5 text-[13.5px] font-medium transition-colors duration-150 hover:text-[#E5B88E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                isAbout ? 'text-white' : 'text-white/95'
              }`}
            >
              About
              {isAbout && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#B98256]"
                />
              )}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              id="search-toggle"
              type="button"
              aria-label="Search portal"
              aria-expanded={searchOpen}
              aria-controls="header-search-bar"
              title="Search (Ctrl+K)"
              onClick={() => setSearchOpen((prev) => !prev)}
              className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-white transition-colors hover:border-[#B98256]/50 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            {isAuthenticated ? (
              <>
                <div className="relative hidden sm:block">
                  <button
                    type="button"
                    aria-label="Account menu"
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-[#0B1C30]/60 px-2.5 text-[12.5px] font-medium text-[#F4F0E8] backdrop-blur-md transition-colors duration-150 hover:border-[#B98256]/60 hover:bg-[#142438]/90 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-sm bg-[#B98256]/25 text-[10px] font-semibold text-[#FFEDE3]">
                      {userInitials}
                    </span>
                    <span className="max-w-[100px] truncate">{shortUserName}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#F4F0E8]/70 transition-transform duration-150 ${
                        accountMenuOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Account options"
                      className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-[#38485D] bg-[#0E1D30]/96 p-1.5 text-white shadow-[0_18px_45px_rgba(4,12,24,0.55)] backdrop-blur-xl"
                    >
                      <div className="border-b border-[#38485D] px-2.5 py-2">
                        <p className="truncate text-[13px] font-semibold text-white">
                          {user?.name || 'Active Session'}
                        </p>
                        {user?.email && (
                          <p className="truncate text-[11.5px] text-[#F4F0E8]/65">
                            {user.email}
                          </p>
                        )}
                        <span className="mt-1.5 inline-flex rounded border border-[#B98256]/35 bg-[#B98256]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFEDE3]">
                          {roleLabel}
                        </span>
                      </div>

                      <div className="py-1">
                        <Link
                          role="menuitem"
                          href={dashboardHref}
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[#F4F0E8] transition-colors hover:bg-white/10 hover:text-white"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5 text-[#B98256]" aria-hidden="true" />
                          <span>Go to Dashboard</span>
                        </Link>
                        <Link
                          role="menuitem"
                          href={profileHref}
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[#F4F0E8] transition-colors hover:bg-white/10 hover:text-white"
                        >
                          <User className="h-3.5 w-3.5 text-[#B98256]" aria-hidden="true" />
                          <span>Profile &amp; Settings</span>
                        </Link>
                      </div>

                      <div className="border-t border-[#38485D] pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isSigningOut}
                          onClick={() => void handleSignOut()}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium text-rose-200 transition-colors hover:bg-rose-500/15 hover:text-rose-100 disabled:opacity-60"
                        >
                          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  href={dashboardHref}
                  className="pressable hidden h-8 items-center gap-1.5 rounded-md bg-white px-3.5 text-[13px] font-semibold text-[#142438] shadow-[0_1px_2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.65)] transition-colors duration-150 hover:bg-[#B98256] hover:text-[#142438] sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dashboard</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden rounded-md px-3 py-1.5 text-[13px] font-medium text-[#F4F0E8] transition-colors duration-150 hover:bg-white/10 hover:text-[#E5B88E] sm:inline-flex"
                >
                  Sign in
                </Link>

                <Link
                  href="/register"
                  className="pressable hidden h-8 items-center justify-center rounded-md bg-[#B98256] px-3.5 text-[13px] font-semibold text-[#0E1D30] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] transition-colors duration-150 hover:bg-[#d39c6f] sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                >
                  Join the Union
                </Link>
              </>
            )}

            <button
              id="mobile-menu-open"
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileDrawerOpen}
              onClick={() => setMobileDrawerOpen(true)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-white hover:bg-white/10 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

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
              transition={{ duration: MOTION_DURATION.fast, ease: EASE_OUT }}
              className="border-t border-[#38485D] bg-[#0E1D30]/97 backdrop-blur-xl"
            >
              <div className="mx-auto max-w-7xl px-6 py-4 md:px-10">
                <div className="flex items-center gap-3">
                  <Search className="h-4 w-4 shrink-0 text-[#B98256]" aria-hidden="true" />
                  <label htmlFor="portal-search-input" className="sr-only">
                    Search clubs, events, or student services
                  </label>
                  <input
                    ref={searchInputRef}
                    id="portal-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search clubs, campus events, official notices, or student services..."
                    className="w-full border-0 bg-transparent text-[14px] text-white placeholder:text-[#F4F0E8]/60 focus:outline-none focus:ring-0"
                  />
                  <kbd className="hidden rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[11px] font-medium text-[#F4F0E8]/65 sm:inline-block">
                    Esc
                  </kbd>
                  <button
                    id="search-close"
                    type="button"
                    aria-label="Close search"
                    onClick={() => setSearchOpen(false)}
                    className="cursor-pointer rounded p-1 text-[#F4F0E8] transition-colors hover:text-[#E5B88E]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-3 border-t border-[#38485D] pt-3">
                  {normalizedQuery ? (
                    filteredQuickLinks.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {filteredQuickLinks.map((item) => (
                          <Link
                            key={`${item.category}-${item.href}-${item.label}`}
                            href={item.href}
                            onClick={() => setSearchOpen(false)}
                            className="inline-flex items-center gap-2 rounded-md border border-[#38485D] bg-[#1C2D42] px-3 py-1.5 text-[13px] text-[#F4F0E8] transition-colors hover:border-[#B98256] hover:text-[#E5B88E]"
                          >
                            <span>{item.label}</span>
                            <span className="text-[11px] text-[#F4F0E8]/55">{item.category}</span>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-[#F4F0E8]/70">
                        No matches for &ldquo;{searchQuery.trim()}&rdquo;. Try searching for clubs,
                        events, scholarships, or reporting an issue.
                      </p>
                    )
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 pr-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#B98256]">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        Quick links
                      </span>
                      {suggestedLinks.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setSearchOpen(false)}
                          className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[12.5px] text-[#F4F0E8]/90 transition-colors hover:border-[#B98256]/60 hover:text-[#E5B88E]"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!reduceMotion && scrolled && (
          <motion.div
            aria-hidden="true"
            style={{ scaleX: smoothProgress, transformOrigin: 'left' }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#B98256]"
          />
        )}
      </header>

      <Sheet open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <SheetContent
          side="left"
          aria-labelledby="mobile-drawer-title"
          backdropClassName="bg-[#0B1C30]/75 backdrop-blur-xs"
          className="w-80 max-w-full border-r border-[#38485D] bg-[#0E1D30] p-6 text-white lg:hidden"
        >
          <div className="mb-4 flex items-center justify-between border-b border-[#38485D] pb-4">
            <div className="flex items-center gap-2.5">
              <AmuUnionMonogram className="h-8 w-8 shrink-0" />
              <SheetTitle
                id="mobile-drawer-title"
                className="text-[15px] font-semibold tracking-tight text-white"
              >
                {headerBlock.headline}
              </SheetTitle>
            </div>
            <ModalClose
              aria-label="Close navigation"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#F4F0E8] hover:bg-white/10 hover:text-[#E5B88E]"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              setSearchOpen(true);
            }}
            className="mb-4 flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-[#38485D] bg-[#16273C] px-3 py-2.5 text-left text-[13.5px] text-[#F4F0E8]/80 transition-colors hover:border-[#B98256] hover:text-white"
          >
            <Search className="h-4 w-4 text-[#B98256]" aria-hidden="true" />
            <span>Search clubs, events, notices...</span>
          </button>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1 overflow-y-auto">
            <Link
              href={isHome ? '#home' : '/'}
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-2.5 py-2 text-[15px] font-medium hover:bg-white/5 ${
                isHome ? 'bg-white/10 text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              Home
            </Link>
            <span className="px-2.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B98256]">
              Community
            </span>
            <Link
              href="/community/clubs"
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-3 py-1.5 text-[14px] hover:bg-white/5 ${
                isClubs ? 'bg-white/10 font-medium text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              Clubs &amp; Organizations
            </Link>
            <Link
              href="/community/academic-innovation"
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-3 py-1.5 text-[14px] hover:bg-white/5 ${
                isAcademic ? 'bg-white/10 font-medium text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              Academic &amp; Innovation
            </Link>
            <Link
              href="/community/culture-arts-sports"
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-3 py-1.5 text-[14px] hover:bg-white/5 ${
                isCulture ? 'bg-white/10 font-medium text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              Culture, Arts &amp; Sports
            </Link>
            <span className="px-2.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B98256]">
              Activities
            </span>
            <Link
              href="/activities"
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-3 py-1.5 text-[14px] hover:bg-white/5 ${
                isActivities ? 'bg-white/10 font-medium text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              Events &amp; Calendar
            </Link>
            <Link
              href="/activities/past"
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-3 py-1.5 text-[14px] hover:bg-white/5 ${
                isActivitiesPast ? 'bg-white/10 font-medium text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              Past Highlights
            </Link>
            <span className="px-2.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B98256]">
              Student Services
            </span>
            <Link
              href="/services/report-issue"
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-3 py-1.5 text-[14px] hover:bg-white/5 ${
                isReportService ? 'bg-white/10 font-medium text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              Report a Campus Issue
            </Link>
            <Link
              href="/services/track-concerns"
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-3 py-1.5 text-[14px] hover:bg-white/5 ${
                isTrackService ? 'bg-white/10 font-medium text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              Track Reported Concerns
            </Link>
            <Link
              href="/services/scholarships-internships"
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-3 py-1.5 text-[14px] hover:bg-white/5 ${
                isScholarshipsService ? 'bg-white/10 font-medium text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              Scholarships &amp; Internships
            </Link>
            <Link
              href="/news"
              onClick={() => setMobileDrawerOpen(false)}
              className={`mt-2 rounded-md px-2.5 py-2 text-[15px] font-medium hover:bg-white/5 ${
                isNews ? 'bg-white/10 text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              News
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileDrawerOpen(false)}
              className={`rounded-md px-2.5 py-2 text-[15px] font-medium hover:bg-white/5 ${
                isAbout ? 'bg-white/10 text-[#E5B88E]' : 'text-[#F4F0E8]'
              }`}
            >
              About
            </Link>
            <div className="mt-4 space-y-2 border-t border-[#38485D] pt-5">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-2.5 rounded-md border border-[#38485D] bg-[#0B1C30]/75 px-3 py-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#B98256]/25 text-[11px] font-semibold text-[#FFEDE3]">
                      {userInitials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-white">
                        {user?.name || 'Active Session'}
                      </p>
                      <p className="truncate text-[10.5px] font-semibold uppercase tracking-wider text-[#B98256]">
                        {roleLabel}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileDrawerOpen(false)}
                    className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-white px-4 text-[13.5px] font-semibold text-[#142438] transition-colors hover:bg-[#B98256]"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    <span>Dashboard</span>
                  </Link>
                  <button
                    type="button"
                    disabled={isSigningOut}
                    onClick={() => void handleSignOut()}
                    className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#38485D] px-4 text-[13.5px] font-medium text-[#F4F0E8] hover:border-rose-400/50 hover:text-rose-200 disabled:opacity-60"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="inline-flex h-9 w-full items-center justify-center rounded-md bg-[#B98256] px-4 text-[13.5px] font-semibold text-[#0E1D30]"
                  >
                    Join the Union
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="inline-flex h-9 w-full items-center justify-center rounded-md border border-[#38485D] px-4 text-[13.5px] font-medium text-[#F4F0E8]"
                  >
                    Sign in to Student Portal
                  </Link>
                </>
              )}
            </div>
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
