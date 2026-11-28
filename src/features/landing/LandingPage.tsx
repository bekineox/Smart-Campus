'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { SmartCampusLogo } from '@/components/brand/smart-campus-logo';
import {
  Activity,
  Bolt,
  Building2,
  Check,
  CheckCircle2,
  Compass,
  Compass as ExploreIcon,
  Droplets,
  Eye,
  GraduationCap,
  Layers,
  Library,
  Map as MapIcon,
  MapPin,
  Minus,
  Plus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  User,
  Utensils,
  Wrench,
} from 'lucide-react';

interface MapIssueMarker {
  id: string;
  building: string;
  title: string;
  detail: string;
  status: 'In Progress' | 'Investigating' | 'Resolved' | 'Urgent';
  tone: 'secondary' | 'primary' | 'error';
  top: string;
  left: string;
  tooltipSide: 'left' | 'right';
  department: string;
  updatedAgo: string;
  affected: string;
}

const MAP_MARKERS: MapIssueMarker[] = [
  {
    id: 'dorm-a',
    building: 'Dormitory Block A',
    title: 'Low water pressure',
    detail: 'Water & Sanitation crew regulating main riser pressure on floors 3–5.',
    status: 'In Progress',
    tone: 'secondary',
    top: '42%',
    left: '21.5%',
    tooltipSide: 'left',
    department: 'Water & Sanitation',
    updatedAgo: '12m ago',
    affected: '120+ Residents',
  },
  {
    id: 'sports-pavilion',
    building: 'Sports Pavilion',
    title: 'Gym locker room lighting',
    detail: 'Emergency circuit inspection dispatched to west locker wing.',
    status: 'Urgent',
    tone: 'error',
    top: '18%',
    left: '21%',
    tooltipSide: 'left',
    department: 'Electrical Operations',
    updatedAgo: '6m ago',
    affected: '65 Students',
  },
  {
    id: 'north-cafeteria',
    building: 'North Cafeteria',
    title: 'Dining hall refrigeration',
    detail: 'Walk-in cold storage compressor sensor replaced and verified.',
    status: 'Resolved',
    tone: 'primary',
    top: '23%',
    left: '42%',
    tooltipSide: 'left',
    department: 'HVAC & Refrigeration',
    updatedAgo: '2h ago',
    affected: '340 Diners',
  },
  {
    id: 'central-library',
    building: 'Central Library',
    title: 'Study pod electrical outlet',
    detail: '2nd floor quiet wing power strip and breaker restored.',
    status: 'Resolved',
    tone: 'primary',
    top: '46%',
    left: '54%',
    tooltipSide: 'left',
    department: 'Electrical Operations',
    updatedAgo: '1h ago',
    affected: '28 Students',
  },
  {
    id: 'science-complex',
    building: 'Science Complex',
    title: 'Lecture Hall projector issue',
    detail: 'AV technician testing HDMI matrix switcher in Room 204.',
    status: 'Investigating',
    tone: 'secondary',
    top: '37%',
    left: '81%',
    tooltipSide: 'right',
    department: 'Classroom AV & IT',
    updatedAgo: '24m ago',
    affected: '85 Students',
  },
];

interface LifecycleStage {
  step: number;
  label: string;
  sublabel: string;
  statusBadge: string;
  statusText: string;
  description: string;
}

const LIFECYCLE_STAGES: LifecycleStage[] = [
  {
    step: 1,
    label: 'Reported',
    sublabel: '10:14 AM · Student',
    statusBadge: 'REPORTED',
    statusText: 'Reported',
    description:
      'A resident in Dormitory A reported low water pressure on floors 3–5 with a location pin.',
  },
  {
    step: 2,
    label: 'Assigned',
    sublabel: '10:28 AM · Water & Sanitation',
    statusBadge: 'ASSIGNED',
    statusText: 'Assigned',
    description:
      'Smart Campus routed the ticket to Water & Sanitation and assigned an on-duty specialist.',
  },
  {
    step: 3,
    label: 'In progress',
    sublabel: 'Maintenance team on site',
    statusBadge: 'IN PROGRESS',
    statusText: 'In progress',
    description:
      'Students on floors 3–5 reported low water pressure. The Water & Sanitation team has been assigned and is working on the issue.',
  },
  {
    step: 4,
    label: 'Resolved',
    sublabel: 'Awaiting student verification',
    statusBadge: 'RESOLVED',
    statusText: 'Verified & Resolved',
    description:
      'Main booster valve pressure was restored and residents confirmed normal water flow.',
  },
];

interface BoardIssueCard {
  id: string;
  status: 'In progress' | 'Investigating' | 'Resolved' | 'Assigned';
  statusStyle: 'secondary' | 'primary' | 'neutral';
  updated: string;
  title: string;
  description: string;
  location: string;
  category:
    | 'Dormitories'
    | 'Classrooms & Labs'
    | 'Dining'
    | 'Power & Water'
    | 'Safety'
    | 'Outdoor Areas';
  secondaryCategory?:
    | 'Dormitories'
    | 'Classrooms & Labs'
    | 'Dining'
    | 'Power & Water'
    | 'Safety'
    | 'Outdoor Areas';
  footerMeta: string;
  isVerified?: boolean;
  icon: 'apartment' | 'school' | 'library' | 'restaurant';
}

const BOARD_CATEGORIES = [
  'All areas',
  'Dormitories',
  'Classrooms & Labs',
  'Dining',
  'Power & Water',
  'Safety',
  'Outdoor Areas',
] as const;

const BOARD_ISSUES: BoardIssueCard[] = [
  {
    id: 'board-1',
    status: 'In progress',
    statusStyle: 'secondary',
    updated: 'Updated 22 min ago',
    title: 'Low water pressure in 4th floor showers',
    description: 'Residents in Block A reported low shower water flow on upper floors.',
    location: 'Dormitory A',
    category: 'Dormitories',
    secondaryCategory: 'Power & Water',
    footerMeta: '42 students following',
    icon: 'apartment',
  },
  {
    id: 'board-2',
    status: 'Investigating',
    statusStyle: 'secondary',
    updated: 'Updated 1 hour ago',
    title: 'Lecture Hall projector flickering',
    description: 'HDMI connection drops intermittent signal during lecture presentations.',
    location: 'Science Complex Room 204',
    category: 'Classrooms & Labs',
    secondaryCategory: 'Power & Water',
    footerMeta: '18 students following',
    icon: 'school',
  },
  {
    id: 'board-3',
    status: 'Resolved',
    statusStyle: 'primary',
    updated: 'Updated 2 hours ago',
    title: 'Library 2nd floor study pod outlet restored',
    description: 'Electrical outlet replaced and tested in eastern quiet study area.',
    location: 'Central Library',
    category: 'Power & Water',
    secondaryCategory: 'Classrooms & Labs',
    footerMeta: 'Verified by students',
    isVerified: true,
    icon: 'library',
  },
  {
    id: 'board-4',
    status: 'Assigned',
    statusStyle: 'neutral',
    updated: 'Updated 3 hours ago',
    title: 'Dining Hall east entrance door sensor delay',
    description: 'Automatic sliding doors slow to open during high morning traffic.',
    location: 'North Dining',
    category: 'Dining',
    secondaryCategory: 'Safety',
    footerMeta: '15 students following',
    icon: 'restaurant',
  },
  {
    id: 'board-5',
    status: 'In progress',
    statusStyle: 'secondary',
    updated: 'Updated 40 min ago',
    title: 'West walkway solar bollard lamps dim',
    description: 'Three pathway lights between Gate 3 and Sports Pavilion need battery swap.',
    location: 'West Campus Walkway',
    category: 'Outdoor Areas',
    secondaryCategory: 'Safety',
    footerMeta: '27 students following',
    icon: 'apartment',
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

function CardLocationIcon({ type }: { type: BoardIssueCard['icon'] }) {
  switch (type) {
    case 'apartment':
      return <Building2 className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />;
    case 'school':
      return <GraduationCap className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />;
    case 'library':
      return <Library className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />;
    case 'restaurant':
      return <Utensils className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />;
  }
}

export function LandingPage() {
  const [selectedMarkerId, setSelectedMarkerId] = useState<string>('dorm-a');
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapStatusFilter, setMapStatusFilter] = useState<'ALL' | 'primary' | 'secondary' | 'error'>('ALL');
  const [activeLifecycleStep, setActiveLifecycleStep] = useState<number>(3);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All areas');
  const [demoStudentVerified, setDemoStudentVerified] = useState<boolean>(false);
  const [liveOverview, setLiveOverview] = useState<{
    openCount: number;
    resolvedCount: number;
    teamsCount: number;
    avgResponseLabel: string;
    categories: string[];
    issues: BoardIssueCard[];
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    let cancelled = false;

    fetch('/api/public/overview')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            hasLiveData?: boolean;
            stats?: {
              openCount: number;
              resolvedCount: number;
              teamsCount: number;
              avgResponseLabel: string;
            };
            categories?: Array<{ value: string; label: string }>;
            issues?: Array<{
              id: string;
              title: string;
              description: string;
              category: string;
              categoryLabel: string;
              status: string;
              location: string;
              supportVotesCount: number;
              affectedStudentsCount: number;
              updatedAt: string;
            }>;
          } | null
        ) => {
          if (cancelled || !payload?.hasLiveData || !payload.stats) return;

          const mappedIssues: BoardIssueCard[] = (payload.issues ?? []).map((item) => {
            const upperStatus = item.status.toUpperCase();
            const statusText: BoardIssueCard['status'] =
              upperStatus === 'RESOLVED'
                ? 'Resolved'
                : upperStatus === 'IN_PROGRESS'
                  ? 'In progress'
                  : upperStatus === 'ASSIGNED'
                    ? 'Assigned'
                    : 'Investigating';

            const statusStyle: BoardIssueCard['statusStyle'] =
              upperStatus === 'RESOLVED'
                ? 'primary'
                : upperStatus === 'IN_PROGRESS' || upperStatus === 'VERIFICATION'
                  ? 'secondary'
                  : 'neutral';

            const lowerLoc = item.location.toLowerCase();
            const icon: BoardIssueCard['icon'] = lowerLoc.includes('library')
              ? 'library'
              : lowerLoc.includes('cafeteria') || lowerLoc.includes('dining')
                ? 'restaurant'
                : lowerLoc.includes('science') || lowerLoc.includes('lecture') || lowerLoc.includes('lab')
                  ? 'school'
                  : 'apartment';

            const followers = Math.max(
              item.affectedStudentsCount || 0,
              item.supportVotesCount || 0,
              1
            );

            const diffMins = Math.max(
              1,
              Math.round((Date.now() - new Date(item.updatedAt).getTime()) / 60000)
            );
            const updatedLabel =
              diffMins < 60
                ? `Updated ${diffMins} min ago`
                : diffMins < 1440
                  ? `Updated ${Math.round(diffMins / 60)}h ago`
                  : `Updated ${Math.round(diffMins / 1440)}d ago`;

            return {
              id: item.id,
              status: statusText,
              statusStyle,
              updated: updatedLabel,
              title: item.title,
              description: item.description,
              location: item.location,
              category: item.categoryLabel as BoardIssueCard['category'],
              footerMeta:
                statusText === 'Resolved'
                  ? 'Verified / Resolved'
                  : `${followers} student${followers === 1 ? '' : 's'} affected`,
              isVerified: statusText === 'Resolved',
              icon,
            };
          });

          const liveCategories = Array.from(
            new Set([
              'All areas',
              ...(payload.categories?.map((c) => c.label) ?? []),
              ...mappedIssues.map((i) => i.category),
            ])
          );

          setLiveOverview({
            openCount: payload.stats.openCount,
            resolvedCount: payload.stats.resolvedCount,
            teamsCount: payload.stats.teamsCount,
            avgResponseLabel: payload.stats.avgResponseLabel,
            categories: liveCategories,
            issues: mappedIssues.length > 0 ? mappedIssues : BOARD_ISSUES,
          });
        }
      )
      .catch(() => {
        // Retain static preview data when offline or during static unit renders
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedMarker = useMemo(
    () => MAP_MARKERS.find((m) => m.id === selectedMarkerId) ?? MAP_MARKERS[0],
    [selectedMarkerId]
  );

  const visibleMarkers = useMemo(
    () =>
      mapStatusFilter === 'ALL'
        ? MAP_MARKERS
        : MAP_MARKERS.filter((m) => m.tone === mapStatusFilter),
    [mapStatusFilter]
  );

  const currentLifecycle = useMemo(
    () =>
      LIFECYCLE_STAGES.find((s) => s.step === activeLifecycleStep) ??
      LIFECYCLE_STAGES[2],
    [activeLifecycleStep]
  );

  const boardCategories = liveOverview?.categories ?? [...BOARD_CATEGORIES];
  const boardIssuesSource = liveOverview?.issues ?? BOARD_ISSUES;

  const filteredBoardIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return boardIssuesSource.filter((issue) => {
      const matchesCategory =
        selectedCategory === 'All areas' ||
        issue.category === selectedCategory ||
        issue.secondaryCategory === selectedCategory;

      const matchesQuery =
        !q ||
        issue.title.toLowerCase().includes(q) ||
        issue.description.toLowerCase().includes(q) ||
        issue.location.toLowerCase().includes(q) ||
        issue.category.toLowerCase().includes(q);

      return matchesCategory && matchesQuery;
    }).slice(0, 4);
  }, [boardIssuesSource, searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#F5F9F7] text-[#051F20] antialiased selection:bg-[#CFF5EA] selection:text-[#051F20] [--background:#F5F9F7] [--foreground:#051F20] [--card:#FFFFFF] [--card-foreground:#051F20] [--primary:#0F6B5B] [--primary-hover:#0F3D36] [--primary-foreground:#FFFFFF] [--secondary:#EAF4EE] [--secondary-foreground:#235347] [--muted:#EDF5F0] [--muted-foreground:#3E5C50] [--accent:#CFF5EA] [--accent-foreground:#0B2B26] [--border:#D7E7DE] [--input:#D7E7DE] [--ring:#0F6B5B] [--surface-mint:#DAF1DE] [--surface-mint-border:#8EB69B]">
      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 w-full border-b border-[#D7E7DE] bg-white/95 backdrop-blur-md shadow-[0_1px_2px_0_rgba(5,31,32,0.04)]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="inline-flex items-center group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
            >
              <SmartCampusLogo
                size="md"
                tone="primary"
                className="[&_span:first-child]:transition-transform [&_span:first-child]:duration-200 group-hover:[&_span:first-child]:scale-105"
              />
            </Link>

            <nav
              aria-label="Primary Navigation"
              className="hidden md:flex items-center gap-6 ml-3 text-[14px]"
            >
              <a
                aria-current="page"
                href="#top"
                className="border-b-2 border-[#0F6B5B] py-2 font-semibold text-[#0F6B5B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
              >
                Home
              </a>
              <Link
                href="/student/report-issue"
                className="rounded-sm py-2 text-[#235347] transition-colors hover:text-[#051F20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
              >
                Report an Issue
              </Link>
              <a
                href="#campus-explorer"
                className="rounded-sm py-2 text-[#235347] transition-colors hover:text-[#051F20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
              >
                Explore
              </a>
              <a
                href="#how-it-works"
                className="rounded-sm py-2 text-[#235347] transition-colors hover:text-[#051F20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
              >
                How It Works
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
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
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main
        id="top"
        className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-[1440px] bg-[#F5F9F7] px-4 pt-10 sm:px-8 sm:pt-12"
      >
        <div className="flex w-full flex-col">
          {/* SECTION 1: HERO */}
          <section
            aria-labelledby="hero-heading"
            className="relative flex w-full flex-col items-center pt-4 pb-12 text-center"
          >
            {/* Radial Dot Grid Backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-45 bg-[radial-gradient(#8EB69B_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_20%,#000_70%,transparent_100%)]"
            />

            <motion.div
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
              className="relative z-10 mx-auto flex max-w-4xl flex-col items-center"
            >
              {/* Eyebrow Pill */}
              <motion.div
                variants={fadeUp}
                className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#8EB69B]/60 bg-[#DAF1DE] px-3.5 py-1 shadow-[0_1px_2px_rgba(5,31,32,0.04)]"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1CA88A] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0F6B5B]" />
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F3D36]">
                  SMART CAMPUS PLATFORM
                </span>
              </motion.div>

              {/* Large Headline */}
              <motion.h1
                id="hero-heading"
                variants={fadeUp}
                className="max-w-3xl text-balance text-[32px] leading-[1.15] font-semibold tracking-[-0.03em] text-[#051F20] sm:text-[42px] md:text-[48px]"
              >
                Turn campus problems into progress.
              </motion.h1>

              {/* Supporting copy */}
              <motion.p
                variants={fadeUp}
                className="mt-3 max-w-2xl text-balance text-[15px] leading-6 text-[#3E5C50] sm:text-[16px]"
              >
                Report problems, track progress, and stay connected with the people working to improve your university.
              </motion.p>

              {/* Action Cluster */}
              <motion.div
                variants={fadeUp}
                className="mt-8 flex flex-wrap items-center justify-center gap-3"
              >
                <Link
                  href="/register"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0F6B5B] px-6 text-[12.5px] font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#0F3D36] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Report an issue</span>
                </Link>
                <a
                  href="#campus-explorer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#D7E7DE] bg-white px-6 text-[12.5px] font-medium text-[#051F20] shadow-[0_1px_2px_rgba(5,31,32,0.05)] transition-all hover:-translate-y-0.5 hover:bg-[#EAF4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                >
                  <ExploreIcon className="h-4 w-4 text-[#3E5C50]" aria-hidden="true" />
                  <span>Explore campus</span>
                </a>
              </motion.div>

              {/* Subtext Line */}
              <motion.p
                variants={fadeUp}
                className="mt-3 text-[13px] text-[#3E5C50]"
              >
                Simple reporting · Clear updates · Connected campus teams
              </motion.p>
            </motion.div>

            {/* SECTION 2: HERO VISUAL — THE INTERACTIVE CAMPUS ACTIVITY MAP */}
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto mt-12 w-full max-w-6xl overflow-hidden rounded-xl border border-[#D7E7DE] bg-white shadow-card-hover"
            >
              {/* Window Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7E7DE] bg-[#EDF5F0] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <MapIcon className="h-4 w-4 text-[#3E5C50]" aria-hidden="true" />
                  <span className="text-[12px] font-semibold text-[#051F20]">
                    Campus Activity Map
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#D7E7DE] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#3E5C50]">
                    Click any building pin to inspect
                  </span>
                </div>

                {/* Interactive Status Legend Filter */}
                <div
                  className="flex flex-wrap items-center gap-2 text-[11px] font-semibold"
                  role="group"
                  aria-label="Filter map pins by status"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setMapStatusFilter((prev) => (prev === 'primary' ? 'ALL' : 'primary'))
                    }
                    aria-pressed={mapStatusFilter === 'primary'}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                      mapStatusFilter === 'primary'
                        ? 'bg-[#BFEFD9] text-[#0B2B26]'
                        : 'hover:bg-[#EAF4EE] text-[#3E5C50]'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0F6B5B]" />
                    <span>Resolved</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMapStatusFilter((prev) => (prev === 'secondary' ? 'ALL' : 'secondary'))
                    }
                    aria-pressed={mapStatusFilter === 'secondary'}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                      mapStatusFilter === 'secondary'
                        ? 'bg-[#CFF5EA] text-[#0F3D36]'
                        : 'hover:bg-[#EAF4EE] text-[#3E5C50]'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                    <span>In Progress / Investigating</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMapStatusFilter((prev) => (prev === 'error' ? 'ALL' : 'error'))
                    }
                    aria-pressed={mapStatusFilter === 'error'}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                      mapStatusFilter === 'error'
                        ? 'bg-[#FFE4E6] text-[#BE123C]'
                        : 'hover:bg-[#EAF4EE] text-[#3E5C50]'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#BE123C]" />
                    <span>Urgent</span>
                  </button>
                </div>
              </div>

              {/* Main Architectural Canvas */}
              <div className="relative flex h-[480px] sm:h-[520px] w-full select-none items-center justify-center overflow-hidden bg-[#F5F9F7] p-4">
                <motion.div
                  animate={{ scale: mapZoom }}
                  transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                  className="relative h-full w-full"
                >
                  {/* Grid & Architecture Lines */}
                  <svg
                    viewBox="0 0 1000 500"
                    preserveAspectRatio="xMidYMid slice"
                    className="absolute inset-0 h-full w-full text-[#D7E7DE]"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <pattern
                        id="campus-grid"
                        width="40"
                        height="40"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M 40 0 L 0 0 0 40"
                          fill="none"
                          stroke="currentColor"
                          strokeDasharray="3 3"
                          strokeWidth="0.8"
                        />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#campus-grid)" />

                    {/* Connecting Walkways */}
                    <motion.path
                      d="M 275 210 L 460 215 M 650 215 L 720 210 M 420 150 L 480 190 M 550 300 L 740 370"
                      fill="none"
                      opacity="0.75"
                      stroke="#8EB69B"
                      strokeDasharray="5 5"
                      strokeWidth="1.4"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.5, ease: 'easeOut' }}
                    />

                    {/* Dormitory Block A */}
                    <path
                      onClick={() => setSelectedMarkerId('dorm-a')}
                      className="cursor-pointer transition-colors duration-200"
                      d="M 120 180 L 260 160 L 290 260 L 150 280 Z"
                      fill={selectedMarkerId === 'dorm-a' ? '#DAF1DE' : '#FFFFFF'}
                      stroke={selectedMarkerId === 'dorm-a' ? '#0F6B5B' : '#8EB69B'}
                      strokeWidth={selectedMarkerId === 'dorm-a' ? '2.2' : '1.5'}
                    />
                    {/* Student Center */}
                    <path
                      d="M 160 300 L 280 280 L 305 370 L 185 390 Z"
                      fill="#FFFFFF"
                      stroke="#8EB69B"
                      strokeWidth="1.5"
                    />
                    {/* Central Library */}
                    <polygon
                      onClick={() => setSelectedMarkerId('central-library')}
                      className="cursor-pointer transition-colors duration-200"
                      points="460,190 540,150 630,170 650,240 590,300 500,290 450,240"
                      fill={selectedMarkerId === 'central-library' ? '#DAF1DE' : '#FFFFFF'}
                      stroke={selectedMarkerId === 'central-library' ? '#0F6B5B' : '#8EB69B'}
                      strokeWidth={selectedMarkerId === 'central-library' ? '2.2' : '1.5'}
                    />
                    {/* Science Complex / Laboratories */}
                    <path
                      onClick={() => setSelectedMarkerId('science-complex')}
                      className="cursor-pointer transition-colors duration-200"
                      d="M 720 140 L 910 140 L 910 240 L 820 240 L 820 280 L 720 280 Z"
                      fill={selectedMarkerId === 'science-complex' ? '#DAF1DE' : '#FFFFFF'}
                      stroke={selectedMarkerId === 'science-complex' ? '#0F6B5B' : '#8EB69B'}
                      strokeWidth={selectedMarkerId === 'science-complex' ? '2.2' : '1.5'}
                    />
                    {/* North Cafeteria */}
                    <rect
                      onClick={() => setSelectedMarkerId('north-cafeteria')}
                      className="cursor-pointer transition-colors duration-200"
                      x="340"
                      y="80"
                      width="160"
                      height="70"
                      rx="4"
                      fill={selectedMarkerId === 'north-cafeteria' ? '#DAF1DE' : '#FFFFFF'}
                      stroke={selectedMarkerId === 'north-cafeteria' ? '#0F6B5B' : '#8EB69B'}
                      strokeWidth={selectedMarkerId === 'north-cafeteria' ? '2.2' : '1.5'}
                    />
                    {/* Sports Pavilion */}
                    <path
                      onClick={() => setSelectedMarkerId('sports-pavilion')}
                      className="cursor-pointer transition-colors duration-200"
                      d="M 140 80 L 270 70 L 285 130 L 155 140 Z"
                      fill={selectedMarkerId === 'sports-pavilion' ? '#FFE4E6' : '#FFFFFF'}
                      stroke={selectedMarkerId === 'sports-pavilion' ? '#BE123C' : '#8EB69B'}
                      strokeWidth={selectedMarkerId === 'sports-pavilion' ? '2.2' : '1.5'}
                    />
                  </svg>

                  {/* Campus Building Labels */}
                  <span className="pointer-events-none absolute top-[35%] left-[17.5%] hidden sm:inline text-[10.5px] font-semibold uppercase tracking-wider text-[#235347]">
                    Dormitory Block A
                  </span>
                  <span className="pointer-events-none absolute top-[64%] left-[19.5%] hidden sm:inline text-[10.5px] font-semibold uppercase tracking-wider text-[#235347]">
                    Student Center
                  </span>
                  <span className="pointer-events-none absolute top-[47%] left-[51.5%] hidden sm:inline text-[10.5px] font-semibold uppercase tracking-wider text-[#235347]">
                    Central Library
                  </span>
                  <span className="pointer-events-none absolute top-[40%] left-[73.5%] hidden sm:inline text-[10.5px] font-semibold uppercase tracking-wider text-[#235347]">
                    Science Complex / Labs
                  </span>
                  <span className="pointer-events-none absolute top-[21%] left-[36.5%] hidden sm:inline text-[10.5px] font-semibold uppercase tracking-wider text-[#235347]">
                    North Cafeteria
                  </span>
                  <span className="pointer-events-none absolute top-[20%] left-[16.5%] hidden sm:inline text-[10.5px] font-semibold uppercase tracking-wider text-[#235347]">
                    Sports Pavilion
                  </span>

                  {/* Interactive Issue Markers */}
                  {visibleMarkers.map((marker) => {
                    const isSelected = marker.id === selectedMarkerId;
                    const borderTone =
                      marker.tone === 'error'
                        ? 'border-l-[#BE123C]'
                        : marker.tone === 'primary'
                          ? 'border-l-[#0F6B5B]'
                          : 'border-l-[#1CA88A]';
                    const statusTextColor =
                      marker.tone === 'error'
                        ? 'text-[#BE123C]'
                        : marker.tone === 'primary'
                          ? 'text-[#0F6B5B]'
                          : 'text-[#0F3D36]';

                    return (
                      <div
                        key={marker.id}
                        style={{ top: marker.top, left: marker.left }}
                        className="absolute -translate-x-1/2 -translate-y-1/2"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedMarkerId(marker.id)}
                          aria-label={`${marker.building}: ${marker.title} (${marker.status})`}
                          className="group relative flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                        >
                          {marker.tone !== 'primary' ? (
                            <>
                              <span
                                className={`absolute inline-flex h-7 w-7 animate-ping rounded-full opacity-65 ${
                                  marker.tone === 'error'
                                    ? 'bg-[#FFE4E6]'
                                    : 'bg-[#1CA88A]'
                                }`}
                              />
                              <span
                                className={`relative inline-flex h-3.5 w-3.5 rounded-full ring-2 ring-white transition-transform group-hover:scale-125 ${
                                  marker.tone === 'error'
                                    ? 'bg-[#BE123C]'
                                    : 'bg-teal-600'
                                }`}
                              />
                            </>
                          ) : (
                            <span className="relative inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#0F6B5B] text-white shadow-xs ring-2 ring-white transition-transform group-hover:scale-125">
                              <Check className="h-2.5 w-2.5" aria-hidden="true" />
                            </span>
                          )}

                          {/* Floating Callout Card */}
                          <motion.div
                            layout
                            className={`absolute ${
                              marker.tooltipSide === 'right'
                                ? 'right-6 -top-4'
                                : 'left-6 -top-3'
                            } hidden sm:block min-w-[205px] rounded-lg border border-[#D7E7DE] border-l-2 ${borderTone} bg-white p-2 text-left shadow-card transition-all ${
                              isSelected
                                ? 'z-30 ring-2 ring-[#0F6B5B]/25 shadow-card-hover scale-[1.03]'
                                : 'z-20 opacity-95 hover:opacity-100'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#051F20]">
                                {marker.building}
                              </span>
                              <span className={`text-[10px] font-semibold ${statusTextColor}`}>
                                {marker.status}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[12px] text-[#3E5C50]">{marker.title}</p>
                          </motion.div>
                        </button>
                      </div>
                    );
                  })}
                </motion.div>

                {/* Human Campus Summary + Selected Marker Spotlight Panel */}
                <div className="absolute bottom-4 left-4 right-4 z-30 rounded-xl border border-[#D7E7DE] bg-white/95 p-3.5 text-left shadow-card-hover backdrop-blur-md md:right-auto md:w-[490px]">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#0F6B5B]" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#051F20]">
                        Campus Activity Summary
                      </span>
                    </div>
                    <span className="text-[11px] text-[#3E5C50]">
                      Updated real time · {selectedMarker.building}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="rounded-lg bg-[#EDF5F0] p-2">
                      <span className="block text-[11px] text-[#3E5C50]">
                        Active Campus Reports
                      </span>
                      <span className="text-[18px] font-semibold text-[#051F20]">
                        {liveOverview ? liveOverview.openCount : 12}
                      </span>
                    </div>
                    <div className="rounded-lg border border-[#8EB69B]/50 bg-[#DAF1DE] p-2">
                      <span className="block text-[11px] text-[#235347]">
                        {liveOverview ? 'Median Resolution' : 'Avg. Time to Assignment'}
                      </span>
                      <span className="text-[18px] font-semibold text-[#0F3D36]">
                        {liveOverview ? liveOverview.avgResponseLabel : '18m'}
                      </span>
                    </div>
                    <div className="rounded-lg bg-[#EDF5F0] p-2">
                      <span className="block text-[11px] text-[#3E5C50]">
                        Teams Responding
                      </span>
                      <span className="text-[18px] font-semibold text-[#051F20]">
                        {liveOverview ? liveOverview.teamsCount : 6}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#D7E7DE] pt-2 text-[11.5px]">
                    <div className="min-w-0">
                      <span className="font-semibold text-[#051F20]">
                        {selectedMarker.building}:
                      </span>{' '}
                      <span className="text-[#3E5C50]">{selectedMarker.detail}</span>
                    </div>
                    <span className="shrink-0 rounded bg-[#DAF1DE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0F3D36]">
                      {selectedMarker.affected}
                    </span>
                  </div>
                </div>

                {/* Compass / Spatial Controls */}
                <div className="absolute top-4 right-4 z-30 flex flex-col gap-1 rounded-lg border border-[#D7E7DE] bg-white p-1 shadow-card">
                  <button
                    type="button"
                    onClick={() => setMapZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                    aria-label="Zoom in campus map"
                    title="Zoom in"
                    className="flex h-7 w-7 items-center justify-center rounded text-[#235347] transition-colors hover:bg-[#EAF4EE] hover:text-[#051F20] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapZoom((z) => Math.max(0.85, Number((z - 0.1).toFixed(2))))}
                    aria-label="Zoom out campus map"
                    title="Zoom out"
                    className="flex h-7 w-7 items-center justify-center rounded text-[#235347] transition-colors hover:bg-[#EAF4EE] hover:text-[#051F20] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMapZoom(1);
                      setMapStatusFilter('ALL');
                      setSelectedMarkerId('dorm-a');
                    }}
                    aria-label="Recenter campus map"
                    title="Recenter"
                    className="flex h-7 w-7 items-center justify-center rounded text-[#235347] transition-colors hover:bg-[#EAF4EE] hover:text-[#051F20] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1"
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          </section>

          {/* SECTION 3: TRUST / AUDIENCE STRIP */}
          <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={fadeUp}
            aria-label="Built for campus stakeholders"
            className="my-6 w-full rounded-xl border border-[#8EB69B]/45 bg-[#EAF4EE]/70 py-8"
          >
            <div className="flex flex-col items-center justify-center px-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#3E5C50]">
                BUILT FOR THE PEOPLE WHO MAKE CAMPUS WORK
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[17px] font-medium text-[#235347]">
                <span className="transition-colors hover:text-[#0F6B5B]">Students</span>
                <span className="font-mono text-[#8EB69B]" aria-hidden="true">
                  ·
                </span>
                <span className="transition-colors hover:text-[#0F6B5B]">
                  Facilities &amp; Maintenance
                </span>
                <span className="font-mono text-[#8EB69B]" aria-hidden="true">
                  ·
                </span>
                <span className="transition-colors hover:text-[#0F6B5B]">
                  Academic Departments
                </span>
                <span className="font-mono text-[#8EB69B]" aria-hidden="true">
                  ·
                </span>
                <span className="transition-colors hover:text-[#0F6B5B]">
                  University Administration
                </span>
              </div>
            </div>
          </motion.section>

          {/* SECTION 4: CORE VALUE PROPOSITION & 3 CAPABILITIES */}
          <section className="w-full py-14 sm:py-16" aria-labelledby="capabilities-heading">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={fadeUp}
              className="mb-10 max-w-3xl"
            >
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
                Clear &amp; Transparent
              </span>
              <h2
                id="capabilities-heading"
                className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
              >
                Everything happening on campus, in one place.
              </h2>
              <p className="mt-2 text-balance text-[15px] leading-6 text-[#3E5C50]">
                Smart Campus connects students with the university teams responsible for keeping campus running. Report an issue, follow its progress, and see when it has been resolved.
              </p>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={staggerContainer}
              className="grid grid-cols-1 gap-6 md:grid-cols-3"
            >
              {/* 01 REPORT */}
              <motion.div
                variants={fadeUp}
                whileHover={{ y: -4 }}
                className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-white p-6 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wider text-[#0F6B5B]">
                      01 / REPORT
                    </span>
                    <MapPin className="h-5 w-5 text-[#0F6B5B]" aria-hidden="true" />
                  </div>
                  <h3 className="mb-1 text-[16px] font-semibold text-[#051F20]">
                    Report with clarity
                  </h3>
                  <p className="text-[14px] leading-relaxed text-[#3E5C50]">
                    Tell us what&apos;s wrong, choose where it happened, and add a photo when useful.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between rounded-lg bg-[#EDF5F0] px-3 py-2 text-[12px] text-[#3E5C50]">
                  <span>Frictionless process</span>
                  <span className="font-semibold text-[#0F6B5B]">Simple reporting</span>
                </div>
              </motion.div>

              {/* 02 TRACK */}
              <motion.div
                variants={fadeUp}
                whileHover={{ y: -4 }}
                className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-white p-6 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wider text-[#0F6B5B]">
                      02 / TRACK
                    </span>
                    <Activity className="h-5 w-5 text-[#0F6B5B]" aria-hidden="true" />
                  </div>
                  <h3 className="mb-1 text-[16px] font-semibold text-[#051F20]">
                    Know what happens next
                  </h3>
                  <p className="text-[14px] leading-relaxed text-[#3E5C50]">
                    Follow your report from submission to assignment, progress, and resolution.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between rounded-lg bg-[#EDF5F0] px-3 py-2 text-[12px] text-[#3E5C50]">
                  <span>Full transparency</span>
                  <span className="font-semibold text-[#0F6B5B]">Clear status updates</span>
                </div>
              </motion.div>

              {/* 03 IMPROVE */}
              <motion.div
                variants={fadeUp}
                whileHover={{ y: -4 }}
                className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-white p-6 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wider text-[#0F6B5B]">
                      03 / IMPROVE
                    </span>
                    <Sparkles className="h-5 w-5 text-[#0F6B5B]" aria-hidden="true" />
                  </div>
                  <h3 className="mb-1 text-[16px] font-semibold text-[#051F20]">
                    Help improve campus
                  </h3>
                  <p className="text-[14px] leading-relaxed text-[#3E5C50]">
                    Your reports help university teams identify recurring problems and prioritize the work that matters most.
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between rounded-lg bg-[#EDF5F0] px-3 py-2 text-[12px] text-[#3E5C50]">
                  <span>Campus impact</span>
                  <span className="font-semibold text-[#0F6B5B]">Better decisions</span>
                </div>
              </motion.div>
            </motion.div>
          </section>

          {/* SECTION 5: INTERACTIVE ISSUE LIFECYCLE SECTION */}
          <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
            aria-labelledby="lifecycle-heading"
            className="my-6 w-full rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card sm:p-8"
          >
            <div className="mb-8 flex flex-col items-start justify-between gap-3 md:flex-row md:items-end">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
                  FROM REPORT TO RESOLUTION
                </span>
                <h2
                  id="lifecycle-heading"
                  className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
                >
                  See how an issue gets resolved.
                </h2>
                <p className="mt-0.5 text-[14px] text-[#3E5C50]">
                  Follow a campus issue from the moment it is reported to the moment the student confirms it&apos;s fixed.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-[#3E5C50]">Ticket reference:</span>
                <span className="rounded bg-[#EAF4EE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#051F20]">
                  TICKET #2025-08412
                </span>
              </div>
            </div>

            <div className="w-full rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-5 sm:p-6">
              <div className="flex flex-col gap-8 lg:flex-row">
                {/* Left: Issue Details & Interactive 4-Step Stepper */}
                <div className="flex-1">
                  <div className="mb-2.5 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#CFF5EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F3D36]">
                      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-[#1CA88A]" />
                      {currentLifecycle.statusBadge}
                    </span>
                    <span className="inline-flex items-center rounded bg-[#EAF4EE] px-2 py-0.5 text-[11px] font-medium text-[#235347]">
                      Water &amp; Sanitation
                    </span>
                    <span className="text-[12px] text-[#3E5C50]">
                      · Dormitory A (Floors 3–5)
                    </span>
                  </div>

                  <h3 className="text-[22px] leading-7 font-semibold tracking-[-0.02em] text-[#051F20]">
                    Water pressure is low in Dormitory A
                  </h3>
                  <p className="mt-1.5 text-[14px] text-[#3E5C50]">
                    {currentLifecycle.description}
                  </p>

                  {/* Interactive 4-Step Progress Stepper */}
                  <div className="mt-7 pt-2">
                    <div
                      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
                      role="group"
                      aria-label="Interactive issue resolution stages"
                    >
                      {LIFECYCLE_STAGES.map((stage, idx) => {
                        const isDone = stage.step < activeLifecycleStep;
                        const isCurrent = stage.step === activeLifecycleStep;
                        return (
                          <button
                            key={stage.step}
                            type="button"
                            onClick={() => setActiveLifecycleStep(stage.step)}
                            aria-pressed={isCurrent}
                            className="group flex flex-col rounded-lg text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                          >
                            <div className="flex w-full items-center">
                              <div
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-all ${
                                  isDone
                                    ? 'bg-[#0F6B5B] text-white'
                                    : isCurrent
                                      ? 'bg-[#0F6B5B] text-white ring-4 ring-[#CFF5EA]'
                                      : 'bg-[#EAF4EE] text-[#3E5C50]'
                                }`}
                              >
                                {isDone ? (
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : isCurrent && stage.step === 3 ? (
                                  <Wrench className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  stage.step
                                )}
                              </div>
                              {idx < LIFECYCLE_STAGES.length - 1 && (
                                <div
                                  className={`h-1 flex-1 transition-colors ${
                                    stage.step < activeLifecycleStep
                                      ? 'bg-[#0F6B5B]'
                                      : 'bg-[#D7E7DE]'
                                  }`}
                                />
                              )}
                            </div>
                            <span
                              className={`mt-2 text-[11.5px] font-semibold ${
                                isCurrent
                                  ? 'text-[#0F6B5B]'
                                  : isDone
                                    ? 'text-[#051F20]'
                                    : 'text-[#3E5C50]'
                              }`}
                            >
                              {stage.label}
                            </span>
                            <span className="text-[11px] text-[#3E5C50]">
                              {stage.sublabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Metadata Spec Grid */}
                  <div className="mt-7 grid grid-cols-1 gap-4 rounded-lg border border-[#D7E7DE] bg-white p-4 shadow-card sm:grid-cols-3">
                    <div>
                      <span className="block text-[11px] font-semibold text-[#3E5C50]">
                        Students Affected
                      </span>
                      <span className="text-[16px] font-semibold text-[#051F20]">
                        120+ Residents
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold text-[#3E5C50]">
                        Department
                      </span>
                      <span className="text-[16px] font-semibold text-[#051F20]">
                        Water &amp; Sanitation
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold text-[#3E5C50]">
                        Current Status
                      </span>
                      <span className="text-[16px] font-semibold text-[#0F6B5B]">
                        {currentLifecycle.statusText}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Activity Panel */}
                <div className="flex w-full flex-col justify-between rounded-xl border border-[#D7E7DE] bg-white p-4 shadow-card lg:w-80">
                  <div>
                    <div className="mb-3 flex items-center justify-between border-b border-[#D7E7DE] pb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#051F20]">
                        Recent Updates
                      </span>
                      <span className="text-[11px] font-medium text-[#0F6B5B]">
                        Live Activity
                      </span>
                    </div>

                    <div className="space-y-3.5">
                      <div className="flex items-start gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#DAF1DE] text-[#0F3D36]">
                          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="truncate text-[11px] font-semibold text-[#051F20]">
                              Water &amp; Sanitation
                            </span>
                            <span className="text-[10px] text-[#3E5C50]">12m ago</span>
                          </div>
                          <p className="mt-0.5 text-[12px] leading-snug text-[#3E5C50]">
                            &ldquo;Maintenance team has started work on the main supply riser.&rdquo;
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#DAF1DE] text-[#0F3D36]">
                          <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="truncate text-[11px] font-semibold text-[#051F20]">
                              Water &amp; Sanitation
                            </span>
                            <span className="text-[10px] text-[#3E5C50]">45m ago</span>
                          </div>
                          <p className="mt-0.5 text-[12px] leading-snug text-[#3E5C50]">
                            &ldquo;Temporary water supply arranged for lower floors while repairs continue.&rdquo;
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAF4EE] text-[#3E5C50]">
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="truncate text-[11px] font-semibold text-[#051F20]">
                              System
                            </span>
                            <span className="text-[10px] text-[#3E5C50]">1h ago</span>
                          </div>
                          <p className="mt-0.5 text-[12px] leading-snug text-[#3E5C50]">
                            Issue automatically updated to In Progress after technician check-in.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#D7E7DE] pt-2.5">
                    <span className="text-[11px] text-[#3E5C50]">3 updates posted today</span>
                    <Link
                      href="/login"
                      className="rounded-sm text-[11px] font-semibold text-[#0F6B5B] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                    >
                      View all updates →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* SECTION 6: HOW IT WORKS (3 STEPS) */}
          <section id="how-it-works" className="w-full py-14 sm:py-16" aria-labelledby="how-it-works-heading">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
                SIMPLE WORKFLOW
              </span>
              <h2
                id="how-it-works-heading"
                className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
              >
                How it works
              </h2>
              <p className="mt-1 text-[14px] text-[#3E5C50]">
                A simple way to report problems and stay informed.
              </p>
            </div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              variants={staggerContainer}
              className="grid grid-cols-1 gap-6 md:grid-cols-3"
            >
              <motion.div
                variants={fadeUp}
                whileHover={{ y: -3 }}
                className="relative rounded-xl border border-[#D7E7DE] bg-white p-7 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-[#DAF1DE] text-[18px] font-semibold text-[#0F3D36]">
                  01
                </div>
                <h3 className="mb-1 text-[16px] font-semibold text-[#051F20]">
                  Report in seconds
                </h3>
                <p className="text-[14px] leading-relaxed text-[#3E5C50]">
                  Tell us what&apos;s wrong, choose where it happened, and add a photo if helpful.
                </p>
              </motion.div>

              <motion.div
                variants={fadeUp}
                whileHover={{ y: -3 }}
                className="relative rounded-xl border border-[#D7E7DE] bg-white p-7 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-[#CFF5EA] text-[18px] font-semibold text-[#0F3D36]">
                  02
                </div>
                <h3 className="mb-1 text-[16px] font-semibold text-[#051F20]">
                  We connect it
                </h3>
                <p className="text-[14px] leading-relaxed text-[#3E5C50]">
                  Your report is routed to the university department responsible for handling it.
                </p>
              </motion.div>

              <motion.div
                variants={fadeUp}
                whileHover={{ y: -3 }}
                className="relative rounded-xl border border-[#D7E7DE] bg-white p-7 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F6B5B] text-[18px] font-semibold text-white">
                  03
                </div>
                <h3 className="mb-1 text-[16px] font-semibold text-[#051F20]">
                  Follow the progress
                </h3>
                <p className="text-[14px] leading-relaxed text-[#3E5C50]">
                  Receive updates as your issue moves from reported to resolved.
                </p>
              </motion.div>
            </motion.div>
          </section>

          {/* SECTION 7: CAMPUS ISSUES BOARD (DISCOVERY) */}
          <section
            id="campus-explorer"
            aria-labelledby="campus-board-heading"
            className="w-full py-12"
          >
            <div className="mb-6 flex flex-col justify-between gap-2 md:flex-row md:items-end">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
                  CAMPUS ISSUE BOARD
                </span>
                <h2
                  id="campus-board-heading"
                  className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
                >
                  See what&apos;s happening around campus.
                </h2>
              </div>
              <p className="text-[13px] text-[#3E5C50]">
                Browse reported campus issues, follow updates, and avoid submitting duplicate reports.
              </p>
            </div>

            {/* Interactive Search & Filter Bar */}
            <div className="mb-6 w-full space-y-3 rounded-xl border border-[#D7E7DE] bg-white p-4 shadow-card">
              <div className="relative w-full">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3E5C50]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search campus issues, buildings, or facilities"
                  placeholder="Search campus issues, buildings, or facilities..."
                  className="h-11 w-full rounded-lg border border-[#D7E7DE] bg-[#F5F9F7] pl-10 pr-4 text-[14px] text-[#051F20] placeholder:text-[#3E5C50] shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
                />
              </div>

              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-1 text-nowrap"
                role="group"
                aria-label="Filter campus issues by area"
              >
                {boardCategories.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      aria-pressed={isActive}
                      className={`rounded-full px-3.5 py-1.5 text-[11px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                        isActive
                          ? 'bg-[#0F6B5B] font-semibold text-white shadow-xs'
                          : 'bg-[#EAF4EE] font-medium text-[#235347] hover:bg-[#DAF1DE] hover:text-[#051F20]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid of Live Issue Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {filteredBoardIssues.map((card) => {
                  const badgeClass =
                    card.statusStyle === 'primary'
                      ? 'bg-[#BFEFD9] text-[#0B2B26]'
                      : card.statusStyle === 'secondary'
                        ? 'bg-[#CFF5EA] text-[#0F3D36]'
                        : 'bg-[#EAF4EE] text-[#235347]';

                  return (
                    <motion.div
                      layout
                      key={card.id}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.25 }}
                      className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-white p-4 shadow-card transition-shadow hover:shadow-card-hover"
                    >
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span
                            className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}
                          >
                            {card.status}
                          </span>
                          <span className="text-[11px] text-[#3E5C50]">{card.updated}</span>
                        </div>
                        <h3 className="line-clamp-2 text-[16px] leading-snug font-semibold text-[#051F20]">
                          {card.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-[13px] text-[#3E5C50]">
                          {card.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between rounded-lg bg-[#EDF5F0] p-2 text-[11px] text-[#3E5C50]">
                        <span className="flex items-center gap-1 font-medium text-[#051F20]">
                          <CardLocationIcon type={card.icon} />
                          {card.location}
                        </span>
                        {card.isVerified ? (
                          <span className="flex items-center gap-0.5 font-semibold text-[#0F6B5B]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            {card.footerMeta}
                          </span>
                        ) : (
                          <span className="font-medium text-[#3E5C50]">{card.footerMeta}</span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </section>

          {/* SECTION 8: CAMPUS IMPACT (CONCEPT-DRIVEN) */}
          <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            variants={fadeUp}
            aria-labelledby="meaningful-change-heading"
            className="my-6 w-full rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card sm:p-8"
          >
            <div className="mb-10 max-w-3xl">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
                MEANINGFUL CHANGE
              </span>
              <h2
                id="meaningful-change-heading"
                className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
              >
                Small reports. Meaningful change.
              </h2>
              <p className="mt-1 text-[14px] text-[#3E5C50]">
                When students and university teams share the same view of campus problems, small reports can lead to meaningful improvements.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-6">
                <div>
                  <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F6B5B] text-white">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#051F20]">More visibility</h3>
                  <p className="mt-1 text-[13px] text-[#3E5C50]">
                    Students can see the status of reported issues at every stage.
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-6">
                <div>
                  <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F6B5B] text-white">
                    <Bolt className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#051F20]">Faster coordination</h3>
                  <p className="mt-1 text-[13px] text-[#3E5C50]">
                    Departments receive the reports relevant to them without bureaucratic delays.
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-6">
                <div>
                  <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F6B5B] text-white">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#051F20]">Less duplication</h3>
                  <p className="mt-1 text-[13px] text-[#3E5C50]">
                    Students can discover existing issues before submitting another report.
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-[#F5F9F7] p-6">
                <div>
                  <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F6B5B] text-white">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#051F20]">Better decisions</h3>
                  <p className="mt-1 text-[13px] text-[#3E5C50]">
                    University teams can identify recurring problems and prioritize improvements.
                  </p>
                </div>
              </div>
            </div>
          </motion.section>

          {/* SECTION 9: ONE PLATFORM. EVERY CAMPUS TEAM (SPLIT PREVIEW) */}
          <section className="w-full py-14 sm:py-16" aria-labelledby="connected-experience-heading">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
                CONNECTED EXPERIENCE
              </span>
              <h2
                id="connected-experience-heading"
                className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
              >
                One platform. Every campus team.
              </h2>
              <p className="mt-1 text-[14px] text-[#3E5C50]">
                Connect everyday student experiences with the university teams responsible for solving campus problems.
              </p>

              <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#D7E7DE] bg-[#EAF4EE] px-3.5 py-1.5 text-[11.5px] font-semibold text-[#235347]">
                <span>Student</span>
                <span aria-hidden="true">→</span>
                <span>Smart Campus</span>
                <span aria-hidden="true">→</span>
                <span>Department</span>
                <span aria-hidden="true">→</span>
                <span>Staff</span>
                <span aria-hidden="true">→</span>
                <span>Resolution</span>
                <span aria-hidden="true">→</span>
                <span className="text-[#0F6B5B]">Student verification</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Left Preview: Student Portal */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card">
                <div>
                  <div className="mb-4 flex items-center justify-between border-b border-[#D7E7DE] pb-3">
                    <div className="flex items-center gap-2">
                      <User className="h-5 w-5 text-[#0F6B5B]" aria-hidden="true" />
                      <h3 className="text-[16px] font-semibold text-[#051F20]">Student Portal</h3>
                    </div>
                    <span className="rounded bg-[#EAF4EE] px-2 py-0.5 text-[11px] font-semibold text-[#235347]">
                      Mobile-First View
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-xl border border-[#D7E7DE] bg-[#EDF5F0] p-4">
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#051F20]">
                          My Reports
                        </span>
                        <span className="text-[11px] font-medium text-[#0F6B5B]">
                          Active updates
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between rounded-lg border border-[#D7E7DE] bg-white p-2.5 shadow-2xs">
                          <div className="min-w-0">
                            <span className="block truncate text-[13px] font-semibold text-[#051F20]">
                              Lab 402 — Air conditioning
                            </span>
                            <span className="text-[11px] text-[#3E5C50]">Science Building</span>
                          </div>
                          <span className="rounded bg-[#CFF5EA] px-2.5 py-1 text-[11px] font-semibold text-[#0F3D36]">
                            In progress
                          </span>
                        </div>

                        <div className="flex items-center justify-between rounded-lg border border-[#D7E7DE] bg-white p-2.5 shadow-2xs">
                          <div className="min-w-0">
                            <span className="block truncate text-[13px] font-semibold text-[#051F20]">
                              Dormitory 3B — Sink drainage
                            </span>
                            <span className="text-[11px] text-[#3E5C50]">
                              Work completed today
                            </span>
                          </div>
                          {demoStudentVerified ? (
                            <span className="inline-flex items-center gap-1 rounded bg-[#DAF1DE] px-2.5 py-1 text-[11px] font-semibold text-[#0F3D36]">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Verified ✓
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDemoStudentVerified(true)}
                              className="rounded-lg bg-[#0F6B5B] px-3 py-1 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-[#0F3D36] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                            >
                              Verify resolution
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-between rounded-lg border border-[#D7E7DE] bg-white p-2.5 shadow-2xs">
                          <div className="min-w-0">
                            <span className="block truncate text-[13px] font-semibold text-[#051F20]">
                              Library — Power outlet
                            </span>
                            <span className="text-[11px] text-[#3E5C50]">Quiet study wing</span>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded bg-[#DAF1DE] px-2.5 py-1 text-[11px] font-semibold text-[#0F3D36]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Verified ✓
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#D7E7DE] bg-[#EDF5F0] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#051F20]">
                          Student Verification
                        </span>
                        {demoStudentVerified && (
                          <button
                            type="button"
                            onClick={() => setDemoStudentVerified(false)}
                            className="inline-flex items-center gap-1 rounded-sm text-[11px] font-medium text-[#0F6B5B] hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Reset demo
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[13px] text-[#3E5C50]">
                        When work is marked complete by facilities, students confirm the fix before the ticket is officially closed.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#D7E7DE] pt-3 text-[12px] text-[#3E5C50]">
                  <span>Student Interface</span>
                  <span className="font-semibold text-[#0F6B5B]">Instant updates</span>
                </div>
              </div>

              {/* Right Preview: Operations Workspace */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card">
                <div>
                  <div className="mb-4 flex items-center justify-between border-b border-[#D7E7DE] pb-3">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="h-5 w-5 text-[#0F6B5B]" aria-hidden="true" />
                      <h3 className="text-[16px] font-semibold text-[#051F20]">
                        Operations Workspace
                      </h3>
                    </div>
                    <span className="rounded bg-[#EAF4EE] px-2 py-0.5 text-[11px] font-semibold text-[#235347]">
                      Facilities Dashboard
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-xl border border-[#D7E7DE] bg-[#EDF5F0] p-4">
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#051F20]">
                          Priority Issues
                        </span>
                        <span className="text-[11px] text-[#3E5C50]">Active Queue</span>
                      </div>

                      <div className="space-y-2 text-[12.5px]">
                        <div className="flex items-center justify-between rounded-lg border border-[#D7E7DE] bg-white p-2.5 shadow-2xs">
                          <div>
                            <span className="font-semibold text-[#BE123C]">
                              [P1] Water supply
                            </span>
                            <span className="ml-1 text-[#3E5C50]">· Dorm A</span>
                          </div>
                          <span className="rounded bg-[#CFF5EA] px-2 py-0.5 text-[11px] font-semibold text-[#0F3D36]">
                            In progress
                          </span>
                        </div>

                        <div className="flex items-center justify-between rounded-lg border border-[#D7E7DE] bg-white p-2.5 shadow-2xs">
                          <div>
                            <span className="font-semibold text-[#0F6B5B]">
                              [P2] Projector
                            </span>
                            <span className="ml-1 text-[#3E5C50]">· Lecture Hall 204</span>
                          </div>
                          <span className="rounded bg-[#EAF4EE] px-2 py-0.5 text-[11px] font-semibold text-[#235347]">
                            Assigned
                          </span>
                        </div>

                        <div className="flex items-center justify-between rounded-lg border border-[#D7E7DE] bg-white p-2.5 shadow-2xs">
                          <div>
                            <span className="font-medium text-[#051F20]">[P3] Lighting</span>
                            <span className="ml-1 text-[#3E5C50]">· Room 102</span>
                          </div>
                          <span className="rounded bg-[#EDF5F0] px-2 py-0.5 text-[11px] font-semibold text-[#3E5C50]">
                            Queued
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#D7E7DE] bg-[#EDF5F0] p-4">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#051F20]">
                        Simple Actions
                      </span>
                      <p className="mt-1 text-[13px] text-[#3E5C50]">
                        Assign issues to teams, update resolution status, and post clear notes to keep students informed in real time.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#D7E7DE] pt-3 text-[12px] text-[#3E5C50]">
                  <span>Department Workspace</span>
                  <span className="font-semibold text-[#0F6B5B]">Direct coordination</span>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 10: FINAL CTA SECTION */}
          <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={fadeUp}
            aria-labelledby="final-cta-heading"
            className="my-10 w-full rounded-2xl border border-[#8EB69B]/55 bg-[#DAF1DE]/55 p-10 text-center shadow-card sm:p-14"
          >
            <div className="mx-auto flex max-w-2xl flex-col items-center">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
                GET INVOLVED
              </span>
              <h2
                id="final-cta-heading"
                className="mt-1 text-[32px] leading-10 font-semibold tracking-[-0.03em] text-[#051F20] sm:text-[40px]"
              >
                Help make your campus better.
              </h2>
              <p className="mt-3 text-balance text-[15px] leading-6 text-[#235347]">
                See something that needs attention? Report it, follow the progress, and help your campus get it resolved.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0F6B5B] px-7 text-[13px] font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#0F3D36] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Report an issue</span>
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-[#D7E7DE] bg-white px-7 text-[13px] font-medium text-[#051F20] shadow-xs transition-colors hover:bg-[#EAF4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                >
                  <span>Sign in</span>
                </Link>
              </div>

              <p className="mt-5 text-[13px] text-[#3E5C50]">
                Secure campus access · Designed for students and university teams
              </p>
            </div>
          </motion.section>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="mt-12 w-full border-t border-[#D7E7DE] bg-white" aria-label="Footer">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
          <div className="mb-10 grid grid-cols-2 gap-8 md:grid-cols-4">
            <div>
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#235347]">
                Product
              </h3>
              <ul className="space-y-2 text-[13px] text-[#3E5C50]">
                <li>
                  <Link
                    href="/student/report-issue"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Report an Issue
                  </Link>
                </li>
                <li>
                  <a
                    href="#campus-explorer"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Explore
                  </a>
                </li>
                <li>
                  <a
                    href="#how-it-works"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    How It Works
                  </a>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Issue Tracker
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#235347]">
                Platform
              </h3>
              <ul className="space-y-2 text-[13px] text-[#3E5C50]">
                <li>
                  <Link
                    href="/login"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Students
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Departments
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Administration
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Facilities
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#235347]">
                Company
              </h3>
              <ul className="space-y-2 text-[13px] text-[#3E5C50]">
                <li>
                  <a
                    href="#top"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    About
                  </a>
                </li>
                <li>
                  <a
                    href="#how-it-works"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Contact
                  </a>
                </li>
                <li>
                  <a
                    href="#campus-explorer"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Status
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#235347]">
                Legal
              </h3>
              <ul className="space-y-2 text-[13px] text-[#3E5C50]">
                <li>
                  <Link
                    href="/login"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="rounded-sm hover:text-[#0F6B5B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                  >
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#D7E7DE] pt-6 md:flex-row">
            <p className="text-[13px] text-[#3E5C50]">
              © 2025 Smart Campus Platform. Built for the people who make campus work.
            </p>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[#1CA88A]" />
              <span className="text-[11px] font-semibold text-[#235347]">
                Smart Campus Network
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
