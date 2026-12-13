'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Building2,
  Check,
  CheckCircle2,
  Compass,
  Droplets,
  GraduationCap,
  Library,
  Map as MapIcon,
  Minus,
  Plus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  User,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import {
  BOARD_CATEGORIES,
  BOARD_ISSUES,
  EASE_OUT,
  LIFECYCLE_STAGES,
  MAP_MARKERS,
  fadeUp,
  type BoardIssueCard,
} from '@/features/landing/union-data';

export interface LiveIssueOverviewState {
  openCount: number;
  resolvedCount: number;
  teamsCount: number;
  avgResponseLabel: string;
  categories: string[];
  issues: BoardIssueCard[];
}

interface CampusCareShowcaseSectionProps {
  liveOverview: LiveIssueOverviewState | null;
}

function CardLocationIcon({ type }: { type: BoardIssueCard['icon'] }) {
  switch (type) {
    case 'apartment':
      return <Building2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />;
    case 'school':
      return <GraduationCap className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />;
    case 'library':
      return <Library className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />;
    case 'restaurant':
      return <Utensils className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />;
  }
}

export function CampusCareShowcaseSection({ liveOverview }: CampusCareShowcaseSectionProps) {
  const reduceMotion = useReducedMotion();
  const [selectedMarkerId, setSelectedMarkerId] = useState<string>('dorm-a');
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapStatusFilter, setMapStatusFilter] = useState<'ALL' | 'primary' | 'secondary' | 'error'>(
    'ALL'
  );
  const [activeLifecycleStep, setActiveLifecycleStep] = useState<number>(3);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All areas');
  const [demoStudentVerified, setDemoStudentVerified] = useState<boolean>(false);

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
    () => LIFECYCLE_STAGES.find((s) => s.step === activeLifecycleStep) ?? LIFECYCLE_STAGES[2],
    [activeLifecycleStep]
  );

  const boardCategories = liveOverview?.categories ?? [...BOARD_CATEGORIES];
  const boardIssuesSource = liveOverview?.issues ?? BOARD_ISSUES;

  const filteredBoardIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return boardIssuesSource
      .filter((issue) => {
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
      })
      .slice(0, 4);
  }, [boardIssuesSource, searchQuery, selectedCategory]);

  const resolvedCount = liveOverview ? liveOverview.resolvedCount : 48;
  const openCount = liveOverview ? liveOverview.openCount : 12;
  const teamsCount = liveOverview ? liveOverview.teamsCount : 6;
  const responseLabel = liveOverview ? liveOverview.avgResponseLabel : '18m';

  return (
    <section
      id="campus-care"
      aria-labelledby="campus-care-heading"
      className="relative w-full overflow-hidden border-y border-white/10 bg-[#06110F] text-[#F4F7F6]"
    >
      {/* Subtle Emerald Architectural Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[960px] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.14)_0%,transparent_70%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1280px] border-white/10 sm:border-x">
        {/* Transparency Header + Impact Strip */}
        <motion.div
          initial={reduceMotion ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="grid grid-cols-1 divide-y divide-white/10 border-b border-white/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0"
        >
          <div className="px-4 py-12 sm:px-8 sm:py-16 lg:col-span-7">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#34D399]">
              CAMPUS CARE · ISSUE TRACKER &amp; TRANSPARENCY
            </span>
            <h2
              id="campus-care-heading"
              className="mt-2.5 text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-white sm:text-[36px]"
            >
              Look how many campus issues the Union &amp; Facilities solved together.
            </h2>
            <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-[#9DB3AC]">
              Campus Care is our dedicated issue-reporting pillar inside the Student Union
              platform. Inspect live building status on the map, track every fix step-by-step, and
              verify resolutions before tickets close.
            </p>
          </div>

          <div className="grid grid-cols-2 divide-x divide-y divide-white/10 lg:col-span-5">
            <div className="flex flex-col justify-center px-6 py-6">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#8FA8A0]">
                Issues Solved
              </span>
              <span className="mt-1.5 text-[28px] font-semibold tracking-tight tabular-nums text-[#34D399]">
                {resolvedCount}
              </span>
            </div>
            <div className="flex flex-col justify-center px-6 py-6">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#8FA8A0]">
                Active Reports
              </span>
              <span className="mt-1.5 text-[28px] font-semibold tracking-tight tabular-nums text-white">
                {openCount}
              </span>
            </div>
            <div className="flex flex-col justify-center px-6 py-6">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#8FA8A0]">
                Median Fix
              </span>
              <span className="mt-1.5 text-[28px] font-semibold tracking-tight tabular-nums text-white">
                {responseLabel}
              </span>
            </div>
            <div className="flex flex-col justify-center px-6 py-6">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#8FA8A0]">
                Campus Teams
              </span>
              <span className="mt-1.5 text-[28px] font-semibold tracking-tight tabular-nums text-white">
                {teamsCount}
              </span>
            </div>
          </div>
        </motion.div>

        {/* INTERACTIVE CAMPUS ACTIVITY MAP */}
        <div className="px-4 py-10 sm:px-8 sm:py-12">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(14px)' }}
            whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="overflow-hidden rounded-xl border border-white/12 bg-[#0A1916]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0D211D] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <MapIcon className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                <span className="text-[12.5px] font-semibold text-white">Campus Activity Map</span>
                <span className="hidden items-center gap-1 rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-[#9DB3AC] sm:inline-flex">
                  Click any building pin to inspect
                </span>
              </div>

              <div
                className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium"
                role="group"
                aria-label="Filter map pins by status"
              >
                <button
                  type="button"
                  onClick={() =>
                    setMapStatusFilter((prev) => (prev === 'primary' ? 'ALL' : 'primary'))
                  }
                  aria-pressed={mapStatusFilter === 'primary'}
                  className={`pressable inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                    mapStatusFilter === 'primary'
                      ? 'bg-[#10B981]/25 text-[#6EE7B7] ring-1 ring-[#10B981]/50'
                      : 'text-[#9DB3AC] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                  <span>Resolved</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMapStatusFilter((prev) => (prev === 'secondary' ? 'ALL' : 'secondary'))
                  }
                  aria-pressed={mapStatusFilter === 'secondary'}
                  className={`pressable inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                    mapStatusFilter === 'secondary'
                      ? 'bg-[#F59E0B]/20 text-[#FCD34D] ring-1 ring-[#F59E0B]/50'
                      : 'text-[#9DB3AC] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                  <span>In Progress / Investigating</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapStatusFilter((prev) => (prev === 'error' ? 'ALL' : 'error'))}
                  aria-pressed={mapStatusFilter === 'error'}
                  className={`pressable inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                    mapStatusFilter === 'error'
                      ? 'bg-[#FB7185]/20 text-[#FDA4AF] ring-1 ring-[#FB7185]/50'
                      : 'text-[#9DB3AC] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-[#FB7185]" />
                  <span>Urgent</span>
                </button>
              </div>
            </div>

            <div className="relative flex h-[480px] w-full select-none items-center justify-center overflow-hidden bg-[#071412] p-4 sm:h-[520px]">
              <motion.div
                animate={{ transform: `scale(${mapZoom})` }}
                transition={
                  reduceMotion ? { duration: 0 } : { type: 'spring', duration: 0.45, bounce: 0.15 }
                }
                className="relative h-full w-full"
              >
                <svg
                  viewBox="0 0 1000 500"
                  preserveAspectRatio="xMidYMid slice"
                  className="absolute inset-0 h-full w-full text-white/10"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <pattern
                      id="campus-grid-dark"
                      width="40"
                      height="40"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 40 0 L 0 0 0 40"
                        fill="none"
                        stroke="currentColor"
                        strokeDasharray="2 4"
                        strokeWidth="0.7"
                      />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#campus-grid-dark)" />

                  <motion.path
                    d="M 275 210 L 460 215 M 650 215 L 720 210 M 420 150 L 480 190 M 550 300 L 740 370"
                    fill="none"
                    opacity="0.7"
                    stroke="#34D399"
                    strokeDasharray="5 5"
                    strokeWidth="1.2"
                    initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 1.1, ease: EASE_OUT }}
                  />

                  <path
                    onClick={() => setSelectedMarkerId('dorm-a')}
                    className="cursor-pointer transition-colors duration-200"
                    d="M 120 180 L 260 160 L 290 260 L 150 280 Z"
                    fill={
                      selectedMarkerId === 'dorm-a'
                        ? 'rgba(16, 185, 129, 0.16)'
                        : 'rgba(255, 255, 255, 0.03)'
                    }
                    stroke={selectedMarkerId === 'dorm-a' ? '#34D399' : 'rgba(255, 255, 255, 0.2)'}
                    strokeWidth={selectedMarkerId === 'dorm-a' ? '2' : '1.2'}
                  />
                  <path
                    d="M 160 300 L 280 280 L 305 370 L 185 390 Z"
                    fill="rgba(255, 255, 255, 0.03)"
                    stroke="rgba(255, 255, 255, 0.18)"
                    strokeWidth="1.2"
                  />
                  <polygon
                    onClick={() => setSelectedMarkerId('central-library')}
                    className="cursor-pointer transition-colors duration-200"
                    points="460,190 540,150 630,170 650,240 590,300 500,290 450,240"
                    fill={
                      selectedMarkerId === 'central-library'
                        ? 'rgba(16, 185, 129, 0.16)'
                        : 'rgba(255, 255, 255, 0.03)'
                    }
                    stroke={
                      selectedMarkerId === 'central-library'
                        ? '#34D399'
                        : 'rgba(255, 255, 255, 0.2)'
                    }
                    strokeWidth={selectedMarkerId === 'central-library' ? '2' : '1.2'}
                  />
                  <path
                    onClick={() => setSelectedMarkerId('science-complex')}
                    className="cursor-pointer transition-colors duration-200"
                    d="M 720 140 L 910 140 L 910 240 L 820 240 L 820 280 L 720 280 Z"
                    fill={
                      selectedMarkerId === 'science-complex'
                        ? 'rgba(16, 185, 129, 0.16)'
                        : 'rgba(255, 255, 255, 0.03)'
                    }
                    stroke={
                      selectedMarkerId === 'science-complex'
                        ? '#34D399'
                        : 'rgba(255, 255, 255, 0.2)'
                    }
                    strokeWidth={selectedMarkerId === 'science-complex' ? '2' : '1.2'}
                  />
                  <rect
                    onClick={() => setSelectedMarkerId('north-cafeteria')}
                    className="cursor-pointer transition-colors duration-200"
                    x="340"
                    y="80"
                    width="160"
                    height="70"
                    rx="4"
                    fill={
                      selectedMarkerId === 'north-cafeteria'
                        ? 'rgba(16, 185, 129, 0.16)'
                        : 'rgba(255, 255, 255, 0.03)'
                    }
                    stroke={
                      selectedMarkerId === 'north-cafeteria'
                        ? '#34D399'
                        : 'rgba(255, 255, 255, 0.2)'
                    }
                    strokeWidth={selectedMarkerId === 'north-cafeteria' ? '2' : '1.2'}
                  />
                  <path
                    onClick={() => setSelectedMarkerId('sports-pavilion')}
                    className="cursor-pointer transition-colors duration-200"
                    d="M 140 80 L 270 70 L 285 130 L 155 140 Z"
                    fill={
                      selectedMarkerId === 'sports-pavilion'
                        ? 'rgba(251, 113, 133, 0.16)'
                        : 'rgba(255, 255, 255, 0.03)'
                    }
                    stroke={
                      selectedMarkerId === 'sports-pavilion'
                        ? '#FB7185'
                        : 'rgba(255, 255, 255, 0.2)'
                    }
                    strokeWidth={selectedMarkerId === 'sports-pavilion' ? '2' : '1.2'}
                  />
                </svg>

                <span className="pointer-events-none absolute top-[35%] left-[17.5%] hidden font-mono text-[10px] uppercase tracking-wider text-[#8FA8A0] sm:inline">
                  Dormitory Block A
                </span>
                <span className="pointer-events-none absolute top-[64%] left-[19.5%] hidden font-mono text-[10px] uppercase tracking-wider text-[#8FA8A0] sm:inline">
                  Student Center
                </span>
                <span className="pointer-events-none absolute top-[47%] left-[51.5%] hidden font-mono text-[10px] uppercase tracking-wider text-[#8FA8A0] sm:inline">
                  Central Library
                </span>
                <span className="pointer-events-none absolute top-[40%] left-[73.5%] hidden font-mono text-[10px] uppercase tracking-wider text-[#8FA8A0] sm:inline">
                  Science Complex / Labs
                </span>
                <span className="pointer-events-none absolute top-[21%] left-[36.5%] hidden font-mono text-[10px] uppercase tracking-wider text-[#8FA8A0] sm:inline">
                  North Cafeteria
                </span>
                <span className="pointer-events-none absolute top-[20%] left-[16.5%] hidden font-mono text-[10px] uppercase tracking-wider text-[#8FA8A0] sm:inline">
                  Sports Pavilion
                </span>

                {visibleMarkers.map((marker) => {
                  const isSelected = marker.id === selectedMarkerId;
                  const borderTone =
                    marker.tone === 'error'
                      ? 'border-l-[#FB7185]'
                      : marker.tone === 'primary'
                        ? 'border-l-[#34D399]'
                        : 'border-l-[#38BDF8]';
                  const statusTextColor =
                    marker.tone === 'error'
                      ? 'text-[#FDA4AF]'
                      : marker.tone === 'primary'
                        ? 'text-[#6EE7B7]'
                        : 'text-[#7DD3FC]';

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
                        className="group relative flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071412]"
                      >
                        {marker.tone !== 'primary' ? (
                          <>
                            {!reduceMotion && (
                              <span
                                className={`absolute inline-flex h-7 w-7 animate-ping rounded-full opacity-55 ${
                                  marker.tone === 'error' ? 'bg-[#FB7185]' : 'bg-[#38BDF8]'
                                }`}
                              />
                            )}
                            <span
                              className={`relative inline-flex h-3.5 w-3.5 rounded-full ring-2 ring-[#071412] transition-transform duration-150 group-hover:scale-125 ${
                                marker.tone === 'error' ? 'bg-[#FB7185]' : 'bg-[#38BDF8]'
                              }`}
                            />
                          </>
                        ) : (
                          <span className="relative inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981] text-[#051F20] ring-2 ring-[#071412] transition-transform duration-150 group-hover:scale-125">
                            <Check className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                        )}

                        <div
                          className={`absolute ${
                            marker.tooltipSide === 'right' ? 'right-6 -top-4' : 'left-6 -top-3'
                          } hidden min-w-[210px] rounded-lg border border-white/15 border-l-2 ${borderTone} bg-[#0D211D]/95 p-2.5 text-left backdrop-blur-md transition-[transform,opacity,border-color] duration-200 ease-[var(--ease-out)] sm:block ${
                            isSelected
                              ? 'z-30 scale-[1.03] border-white/30 shadow-lg'
                              : 'z-20 opacity-85 hover:opacity-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-white">
                              {marker.building}
                            </span>
                            <span className={`font-mono text-[10px] font-medium ${statusTextColor}`}>
                              {marker.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11.5px] text-[#9DB3AC]">{marker.title}</p>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </motion.div>

              {/* Floating Dark Glass HUD */}
              <div className="absolute right-4 bottom-4 left-4 z-30 rounded-xl border border-white/15 bg-[#0A1916]/92 p-4 text-left backdrop-blur-xl md:right-auto md:w-[500px]">
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#34D399]" />
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-white">
                      Campus Activity Summary
                    </span>
                  </div>
                  <span className="font-mono text-[10.5px] text-[#8FA8A0]">
                    Live · {selectedMarker.building}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
                    <span className="block text-[10.5px] text-[#8FA8A0]">Active Campus Reports</span>
                    <span className="mt-0.5 block font-mono text-[17px] font-semibold tabular-nums text-white">
                      {liveOverview ? liveOverview.openCount : 12}
                    </span>
                  </div>
                  <div className="rounded-lg border border-[#34D399]/30 bg-[#10B981]/10 p-2.5">
                    <span className="block text-[10.5px] text-[#A7F3D0]">
                      {liveOverview ? 'Median Resolution' : 'Avg. Time to Assignment'}
                    </span>
                    <span className="mt-0.5 block font-mono text-[17px] font-semibold tabular-nums text-[#34D399]">
                      {liveOverview ? liveOverview.avgResponseLabel : '18m'}
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/5 p-2.5">
                    <span className="block text-[10.5px] text-[#8FA8A0]">Teams Responding</span>
                    <span className="mt-0.5 block font-mono text-[17px] font-semibold tabular-nums text-white">
                      {liveOverview ? liveOverview.teamsCount : 6}
                    </span>
                  </div>
                </div>

                <motion.div
                  key={selectedMarker.id}
                  initial={
                    reduceMotion
                      ? { opacity: 0.7 }
                      : { opacity: 0, transform: 'translateY(4px)' }
                  }
                  animate={{ opacity: 1, transform: 'translateY(0px)' }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[12px]"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-white">{selectedMarker.building}:</span>{' '}
                    <span className="text-[#9DB3AC]">{selectedMarker.detail}</span>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#34D399]/30 bg-[#10B981]/15 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#6EE7B7]">
                    {selectedMarker.affected}
                  </span>
                </motion.div>
              </div>

              {/* Spatial Controls */}
              <div className="absolute top-4 right-4 z-30 flex flex-col gap-1 rounded-lg border border-white/15 bg-[#0D211D]/90 p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                  aria-label="Zoom in campus map"
                  title="Zoom in"
                  className="pressable flex h-7 w-7 items-center justify-center rounded text-[#9DB3AC] hover:bg-white/10 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.max(0.85, Number((z - 0.1).toFixed(2))))}
                  aria-label="Zoom out campus map"
                  title="Zoom out"
                  className="pressable flex h-7 w-7 items-center justify-center rounded text-[#9DB3AC] hover:bg-white/10 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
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
                  className="pressable flex h-7 w-7 items-center justify-center rounded text-[#9DB3AC] hover:bg-white/10 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>

          {/* INTERACTIVE ISSUE LIFECYCLE SECTION */}
          <motion.div
            id="how-it-works"
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={fadeUp}
            className="mt-8 rounded-xl border border-white/12 bg-[#0A1916] p-6 sm:p-8"
          >
            <div className="mb-7 flex flex-col items-start justify-between gap-3 md:flex-row md:items-end">
              <div>
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#34D399]">
                  FROM REPORT TO RESOLUTION
                </span>
                <h3 className="mt-1.5 text-[24px] leading-8 font-semibold tracking-[-0.02em] text-white">
                  See how a Campus Care ticket gets resolved.
                </h3>
                <p className="mt-1 text-[14px] text-[#9DB3AC]">
                  Follow a campus issue from the moment a student reports it to final student
                  verification.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11.5px] text-[#8FA8A0]">Ticket reference:</span>
                <span className="rounded-md border border-white/12 bg-white/5 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#34D399]">
                  TICKET #2025-08412
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#071412] p-5 sm:p-6">
              <div className="flex flex-col gap-8 lg:flex-row">
                <div className="flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full border border-[#34D399]/35 bg-[#10B981]/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#6EE7B7]">
                      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                      {currentLifecycle.statusBadge}
                    </span>
                    <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 text-[11px] text-[#C6D5D0]">
                      Water &amp; Sanitation
                    </span>
                    <span className="text-[12px] text-[#8FA8A0]">· Dormitory A (Floors 3–5)</span>
                  </div>

                  <h4 className="text-[20px] leading-7 font-semibold tracking-tight text-white">
                    Water pressure is low in Dormitory A
                  </h4>

                  <motion.p
                    key={currentLifecycle.step}
                    initial={
                      reduceMotion
                        ? { opacity: 0.7 }
                        : { opacity: 0, transform: 'translateY(4px)' }
                    }
                    animate={{ opacity: 1, transform: 'translateY(0px)' }}
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    className="mt-1.5 min-h-[2.5rem] text-[14px] text-[#9DB3AC]"
                  >
                    {currentLifecycle.description}
                  </motion.p>

                  <div className="mt-6 pt-2">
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
                            className="pressable group flex flex-col rounded-lg text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                          >
                            <div className="flex w-full items-center">
                              <div
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold transition-[background-color,box-shadow,color] duration-200 ${
                                  isDone
                                    ? 'bg-[#10B981] text-[#051F20]'
                                    : isCurrent
                                      ? 'bg-[#34D399] text-[#051F20] ring-4 ring-[#10B981]/25'
                                      : 'border border-white/15 bg-white/5 text-[#8FA8A0]'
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
                                <div className="relative h-0.5 flex-1 overflow-hidden bg-white/12">
                                  <div
                                    className="h-full origin-left bg-[#34D399] transition-transform duration-250 ease-[var(--ease-out)]"
                                    style={{
                                      transform: `scaleX(${stage.step < activeLifecycleStep ? 1 : 0})`,
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                            <span
                              className={`mt-2 text-[12px] font-semibold ${
                                isCurrent
                                  ? 'text-[#34D399]'
                                  : isDone
                                    ? 'text-white'
                                    : 'text-[#8FA8A0]'
                              }`}
                            >
                              {stage.label}
                            </span>
                            <span className="text-[11px] text-[#7D968E]">{stage.sublabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-7 grid grid-cols-1 gap-4 rounded-lg border border-white/10 bg-[#0D211D] p-4 sm:grid-cols-3">
                    <div>
                      <span className="block font-mono text-[10.5px] uppercase tracking-wider text-[#8FA8A0]">
                        Students Affected
                      </span>
                      <span className="mt-0.5 block text-[15px] font-semibold text-white">
                        120+ Residents
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[10.5px] uppercase tracking-wider text-[#8FA8A0]">
                        Department
                      </span>
                      <span className="mt-0.5 block text-[15px] font-semibold text-white">
                        Water &amp; Sanitation
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[10.5px] uppercase tracking-wider text-[#8FA8A0]">
                        Current Status
                      </span>
                      <span className="mt-0.5 block text-[15px] font-semibold text-[#34D399]">
                        {currentLifecycle.statusText}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex w-full flex-col justify-between rounded-xl border border-white/10 bg-[#0D211D] p-4 lg:w-80">
                  <div>
                    <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
                      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-white">
                        Recent Updates
                      </span>
                      <span className="font-mono text-[10.5px] text-[#34D399]">Live Activity</span>
                    </div>

                    <div className="space-y-3.5">
                      <div className="flex items-start gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#34D399]/30 bg-[#10B981]/15 text-[#34D399]">
                          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="truncate text-[11.5px] font-semibold text-white">
                              Water &amp; Sanitation
                            </span>
                            <span className="font-mono text-[10px] text-[#8FA8A0]">12m ago</span>
                          </div>
                          <p className="mt-0.5 text-[12px] leading-snug text-[#9DB3AC]">
                            &ldquo;Maintenance team has started work on the main supply riser.&rdquo;
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#34D399]/30 bg-[#10B981]/15 text-[#34D399]">
                          <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="truncate text-[11.5px] font-semibold text-white">
                              Water &amp; Sanitation
                            </span>
                            <span className="font-mono text-[10px] text-[#8FA8A0]">45m ago</span>
                          </div>
                          <p className="mt-0.5 text-[12px] leading-snug text-[#9DB3AC]">
                            &ldquo;Temporary water supply arranged for lower floors while repairs
                            continue.&rdquo;
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[#9DB3AC]">
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="truncate text-[11.5px] font-semibold text-white">
                              System
                            </span>
                            <span className="font-mono text-[10px] text-[#8FA8A0]">1h ago</span>
                          </div>
                          <p className="mt-0.5 text-[12px] leading-snug text-[#9DB3AC]">
                            Issue automatically updated to In Progress after technician check-in.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="text-[11px] text-[#8FA8A0]">3 updates posted today</span>
                    <Link
                      href="/student/report-issue"
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#34D399] hover:underline"
                    >
                      <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Report an issue
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* CAMPUS ISSUE BOARD (DISCOVERY) */}
          <div id="campus-explorer" className="pt-12" aria-labelledby="campus-board-heading">
            <div className="mb-6 flex flex-col justify-between gap-2 md:flex-row md:items-end">
              <div>
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#34D399]">
                  CAMPUS ISSUE BOARD
                </span>
                <h3
                  id="campus-board-heading"
                  className="mt-1.5 text-[24px] leading-8 font-semibold tracking-[-0.02em] text-white"
                >
                  Browse active &amp; recently resolved campus reports.
                </h3>
              </div>
              <p className="text-[13px] text-[#8FA8A0]">
                Check existing fixes before submitting a duplicate ticket.
              </p>
            </div>

            <div className="mb-6 space-y-3 rounded-xl border border-white/12 bg-[#0A1916] p-4">
              <div className="relative w-full">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8FA8A0]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search campus issues, buildings, or facilities"
                  placeholder="Search campus issues, buildings, or facilities..."
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#071412] pr-10 pl-10 text-[13.5px] text-white placeholder:text-[#7D968E] transition-colors focus-visible:border-[#34D399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/25"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear issue search"
                    className="pressable absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#8FA8A0] hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-nowrap"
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
                      className={`pressable rounded-full px-3.5 py-1 text-[11.5px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] ${
                        isActive
                          ? 'bg-[#34D399] font-semibold text-[#051F20]'
                          : 'border border-white/12 bg-white/5 font-medium text-[#C6D5D0] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredBoardIssues.length === 0 ? (
              <div
                role="status"
                className="rounded-xl border border-white/12 bg-[#0A1916] p-10 text-center"
              >
                <p className="text-[15px] font-semibold text-white">
                  No matching campus reports found
                </p>
                <p className="mt-1 text-[13px] text-[#8FA8A0]">
                  Try clearing your filter or search terms to view all active Campus Care tickets.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All areas');
                  }}
                  className="pressable mt-4 rounded-full bg-[#34D399] px-4 py-2 text-[12px] font-semibold text-[#051F20] hover:bg-[#6EE7B7] cursor-pointer"
                >
                  Show all areas
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <AnimatePresence mode="popLayout" initial={false}>
                  {filteredBoardIssues.map((card) => {
                    const badgeClass =
                      card.statusStyle === 'primary'
                        ? 'border-[#34D399]/30 bg-[#10B981]/15 text-[#6EE7B7]'
                        : card.statusStyle === 'secondary'
                          ? 'border-[#38BDF8]/30 bg-[#38BDF8]/15 text-[#7DD3FC]'
                          : 'border-white/15 bg-white/5 text-[#C6D5D0]';

                    return (
                      <motion.div
                        key={card.id}
                        initial={
                          reduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, transform: 'scale(0.96)' }
                        }
                        animate={{ opacity: 1, transform: 'scale(1)' }}
                        exit={
                          reduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, transform: 'scale(0.96)' }
                        }
                        transition={{ duration: 0.2, ease: EASE_OUT }}
                        className="card-lift flex flex-col justify-between rounded-xl border border-white/12 bg-[#0A1916] p-4 hover:border-[#34D399]/40"
                      >
                        <div>
                          <div className="mb-2.5 flex items-center justify-between">
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${badgeClass}`}
                            >
                              {card.status}
                            </span>
                            <span className="font-mono text-[10.5px] text-[#7D968E]">
                              {card.updated}
                            </span>
                          </div>
                          <h4 className="line-clamp-2 text-[15.5px] leading-snug font-semibold text-white">
                            {card.title}
                          </h4>
                          <p className="mt-1.5 line-clamp-2 text-[13px] text-[#9DB3AC]">
                            {card.description}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between rounded-lg border border-white/10 bg-[#071412] px-2.5 py-2 text-[11px]">
                          <span className="flex items-center gap-1.5 font-medium text-white">
                            <CardLocationIcon type={card.icon} />
                            {card.location}
                          </span>
                          {card.isVerified ? (
                            <span className="flex items-center gap-1 font-medium text-[#34D399]">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              {card.footerMeta}
                            </span>
                          ) : (
                            <span className="text-[#8FA8A0]">{card.footerMeta}</span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* SPLIT PREVIEW: STUDENT VERIFICATION & FACILITIES OPERATIONS */}
          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#0A1916] p-6">
              <div>
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                    <h3 className="text-[15.5px] font-semibold text-white">
                      Student Verification Portal
                    </h3>
                  </div>
                  <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 font-mono text-[10.5px] text-[#9DB3AC]">
                    Accountability Loop
                  </span>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#071412] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#8FA8A0]">
                      My Reports
                    </span>
                    {demoStudentVerified && (
                      <button
                        type="button"
                        onClick={() => setDemoStudentVerified(false)}
                        className="pressable inline-flex items-center gap-1 text-[11px] font-medium text-[#34D399] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Reset demo
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D211D] p-3">
                      <div className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold text-white">
                          Lab 402 — Air conditioning
                        </span>
                        <span className="text-[11px] text-[#8FA8A0]">Science Building</span>
                      </div>
                      <span className="rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/15 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#7DD3FC]">
                        In progress
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D211D] p-3">
                      <div className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold text-white">
                          Dormitory 3B — Sink drainage
                        </span>
                        <span className="text-[11px] text-[#8FA8A0]">Work completed today</span>
                      </div>
                      {demoStudentVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#34D399]/35 bg-[#10B981]/20 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#6EE7B7]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Verified ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDemoStudentVerified(true)}
                          className="pressable rounded-full bg-[#34D399] px-3.5 py-1 text-[11.5px] font-semibold text-[#051F20] hover:bg-[#6EE7B7] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
                        >
                          Verify resolution
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-[12px] text-[#8FA8A0]">
                <span>Students confirm the fix before closure</span>
                <Link href="/student/report-issue" className="font-medium text-[#34D399] hover:underline">
                  Open Student Care →
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#0A1916] p-6">
              <div>
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                    <h3 className="text-[15.5px] font-semibold text-white">
                      Union &amp; Facilities Coordination
                    </h3>
                  </div>
                  <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 font-mono text-[10.5px] text-[#9DB3AC]">
                    SLA Backed
                  </span>
                </div>

                <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#071412] p-4 text-[12.5px]">
                  <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D211D] p-3">
                    <div>
                      <span className="font-mono font-semibold text-[#FDA4AF]">[P1] Water supply</span>
                      <span className="ml-1.5 text-[#8FA8A0]">· Dorm A</span>
                    </div>
                    <span className="rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/15 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#7DD3FC]">
                      In progress
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D211D] p-3">
                    <div>
                      <span className="font-mono font-semibold text-[#34D399]">[P2] Projector</span>
                      <span className="ml-1.5 text-[#8FA8A0]">· Lecture Hall 204</span>
                    </div>
                    <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#C6D5D0]">
                      Assigned
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D211D] p-3">
                    <div>
                      <span className="font-mono font-medium text-white">[P3] Lighting</span>
                      <span className="ml-1.5 text-[#8FA8A0]">· Room 102</span>
                    </div>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10.5px] text-[#8FA8A0]">
                      Queued
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-[12px] text-[#8FA8A0]">
                <span>Direct routing to campus departments</span>
                <span className="font-mono font-medium text-[#34D399]">Full SLA visibility</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
