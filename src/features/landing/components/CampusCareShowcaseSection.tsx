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
      return <Building2 className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />;
    case 'school':
      return <GraduationCap className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />;
    case 'library':
      return <Library className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />;
    case 'restaurant':
      return <Utensils className="h-3.5 w-3.5 text-[#0F6B5B]" aria-hidden="true" />;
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
      className="w-full py-10 sm:py-12"
    >
      {/* Transparency Header + Monthly Impact Strip */}
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={fadeUp}
        className="mb-8 flex flex-col justify-between gap-5 rounded-2xl border border-[#8EB69B]/60 bg-[#DAF1DE]/45 p-6 sm:p-8 lg:flex-row lg:items-center"
      >
        <div className="max-w-2xl">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
            CAMPUS CARE · ISSUE TRACKER &amp; TRANSPARENCY
          </span>
          <h2
            id="campus-care-heading"
            className="mt-1 text-[28px] leading-9 font-semibold tracking-[-0.025em] text-[#051F20]"
          >
            Look how many campus issues the Union &amp; Facilities solved together.
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#235347]">
            Campus Care is our dedicated issue-reporting pillar inside the Student Union platform.
            Inspect live building status on the map, track every fix step-by-step, and verify
            resolutions before tickets close.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[500px]">
          <div className="rounded-xl border border-[#8EB69B]/50 bg-white p-3.5 shadow-2xs">
            <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[#3E5C50]">
              Issues Solved
            </span>
            <span className="mt-1 block text-[22px] font-semibold text-[#0F6B5B]">
              {resolvedCount}
            </span>
          </div>
          <div className="rounded-xl border border-[#D7E7DE] bg-white p-3.5 shadow-2xs">
            <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[#3E5C50]">
              Active Reports
            </span>
            <span className="mt-1 block text-[22px] font-semibold text-[#051F20]">
              {openCount}
            </span>
          </div>
          <div className="rounded-xl border border-[#D7E7DE] bg-white p-3.5 shadow-2xs">
            <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[#3E5C50]">
              Median Fix
            </span>
            <span className="mt-1 block text-[22px] font-semibold text-[#051F20]">
              {responseLabel}
            </span>
          </div>
          <div className="rounded-xl border border-[#D7E7DE] bg-white p-3.5 shadow-2xs">
            <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[#3E5C50]">
              Campus Teams
            </span>
            <span className="mt-1 block text-[22px] font-semibold text-[#051F20]">
              {teamsCount}
            </span>
          </div>
        </div>
      </motion.div>

      {/* INTERACTIVE CAMPUS ACTIVITY MAP */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(16px)' }}
        whileInView={{ opacity: 1, transform: 'translateY(0px)' }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
        className="relative mx-auto w-full overflow-hidden rounded-xl border border-[#D7E7DE] bg-white shadow-card-hover"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7E7DE] bg-[#EDF5F0] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <MapIcon className="h-4 w-4 text-[#3E5C50]" aria-hidden="true" />
            <span className="text-[12px] font-semibold text-[#051F20]">Campus Activity Map</span>
            <span className="hidden items-center gap-1 rounded-full border border-[#D7E7DE] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#3E5C50] sm:inline-flex">
              Click any building pin to inspect
            </span>
          </div>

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
              className={`pressable inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                mapStatusFilter === 'primary'
                  ? 'bg-[#BFEFD9] text-[#0B2B26]'
                  : 'text-[#3E5C50] hover:bg-[#EAF4EE]'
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
              className={`pressable inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                mapStatusFilter === 'secondary'
                  ? 'bg-[#CFF5EA] text-[#0F3D36]'
                  : 'text-[#3E5C50] hover:bg-[#EAF4EE]'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
              <span>In Progress / Investigating</span>
            </button>
            <button
              type="button"
              onClick={() => setMapStatusFilter((prev) => (prev === 'error' ? 'ALL' : 'error'))}
              aria-pressed={mapStatusFilter === 'error'}
              className={`pressable inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
                mapStatusFilter === 'error'
                  ? 'bg-[#FFE4E6] text-[#BE123C]'
                  : 'text-[#3E5C50] hover:bg-[#EAF4EE]'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[#BE123C]" />
              <span>Urgent</span>
            </button>
          </div>
        </div>

        <div className="relative flex h-[480px] w-full select-none items-center justify-center overflow-hidden bg-[#F5F9F7] p-4 sm:h-[520px]">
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
              className="absolute inset-0 h-full w-full text-[#D7E7DE]"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <pattern id="campus-grid" width="40" height="40" patternUnits="userSpaceOnUse">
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

              <motion.path
                d="M 275 210 L 460 215 M 650 215 L 720 210 M 420 150 L 480 190 M 550 300 L 740 370"
                fill="none"
                opacity="0.75"
                stroke="#8EB69B"
                strokeDasharray="5 5"
                strokeWidth="1.4"
                initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 1.1, ease: EASE_OUT }}
              />

              <path
                onClick={() => setSelectedMarkerId('dorm-a')}
                className="cursor-pointer transition-colors duration-200"
                d="M 120 180 L 260 160 L 290 260 L 150 280 Z"
                fill={selectedMarkerId === 'dorm-a' ? '#DAF1DE' : '#FFFFFF'}
                stroke={selectedMarkerId === 'dorm-a' ? '#0F6B5B' : '#8EB69B'}
                strokeWidth={selectedMarkerId === 'dorm-a' ? '2.2' : '1.5'}
              />
              <path
                d="M 160 300 L 280 280 L 305 370 L 185 390 Z"
                fill="#FFFFFF"
                stroke="#8EB69B"
                strokeWidth="1.5"
              />
              <polygon
                onClick={() => setSelectedMarkerId('central-library')}
                className="cursor-pointer transition-colors duration-200"
                points="460,190 540,150 630,170 650,240 590,300 500,290 450,240"
                fill={selectedMarkerId === 'central-library' ? '#DAF1DE' : '#FFFFFF'}
                stroke={selectedMarkerId === 'central-library' ? '#0F6B5B' : '#8EB69B'}
                strokeWidth={selectedMarkerId === 'central-library' ? '2.2' : '1.5'}
              />
              <path
                onClick={() => setSelectedMarkerId('science-complex')}
                className="cursor-pointer transition-colors duration-200"
                d="M 720 140 L 910 140 L 910 240 L 820 240 L 820 280 L 720 280 Z"
                fill={selectedMarkerId === 'science-complex' ? '#DAF1DE' : '#FFFFFF'}
                stroke={selectedMarkerId === 'science-complex' ? '#0F6B5B' : '#8EB69B'}
                strokeWidth={selectedMarkerId === 'science-complex' ? '2.2' : '1.5'}
              />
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
              <path
                onClick={() => setSelectedMarkerId('sports-pavilion')}
                className="cursor-pointer transition-colors duration-200"
                d="M 140 80 L 270 70 L 285 130 L 155 140 Z"
                fill={selectedMarkerId === 'sports-pavilion' ? '#FFE4E6' : '#FFFFFF'}
                stroke={selectedMarkerId === 'sports-pavilion' ? '#BE123C' : '#8EB69B'}
                strokeWidth={selectedMarkerId === 'sports-pavilion' ? '2.2' : '1.5'}
              />
            </svg>

            <span className="pointer-events-none absolute top-[35%] left-[17.5%] hidden text-[10.5px] font-semibold uppercase tracking-wider text-[#235347] sm:inline">
              Dormitory Block A
            </span>
            <span className="pointer-events-none absolute top-[64%] left-[19.5%] hidden text-[10.5px] font-semibold uppercase tracking-wider text-[#235347] sm:inline">
              Student Center
            </span>
            <span className="pointer-events-none absolute top-[47%] left-[51.5%] hidden text-[10.5px] font-semibold uppercase tracking-wider text-[#235347] sm:inline">
              Central Library
            </span>
            <span className="pointer-events-none absolute top-[40%] left-[73.5%] hidden text-[10.5px] font-semibold uppercase tracking-wider text-[#235347] sm:inline">
              Science Complex / Labs
            </span>
            <span className="pointer-events-none absolute top-[21%] left-[36.5%] hidden text-[10.5px] font-semibold uppercase tracking-wider text-[#235347] sm:inline">
              North Cafeteria
            </span>
            <span className="pointer-events-none absolute top-[20%] left-[16.5%] hidden text-[10.5px] font-semibold uppercase tracking-wider text-[#235347] sm:inline">
              Sports Pavilion
            </span>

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
                        {!reduceMotion && (
                          <span
                            className={`absolute inline-flex h-7 w-7 animate-ping rounded-full opacity-65 ${
                              marker.tone === 'error' ? 'bg-[#FFE4E6]' : 'bg-[#1CA88A]'
                            }`}
                          />
                        )}
                        <span
                          className={`relative inline-flex h-3.5 w-3.5 rounded-full ring-2 ring-white transition-transform duration-150 group-hover:scale-125 ${
                            marker.tone === 'error' ? 'bg-[#BE123C]' : 'bg-teal-600'
                          }`}
                        />
                      </>
                    ) : (
                      <span className="relative inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#0F6B5B] text-white shadow-xs ring-2 ring-white transition-transform duration-150 group-hover:scale-125">
                        <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}

                    <div
                      className={`absolute ${
                        marker.tooltipSide === 'right' ? 'right-6 -top-4' : 'left-6 -top-3'
                      } hidden min-w-[205px] rounded-lg border border-[#D7E7DE] border-l-2 ${borderTone} bg-white p-2 text-left shadow-card transition-[transform,opacity,box-shadow] duration-200 ease-[var(--ease-out)] sm:block ${
                        isSelected
                          ? 'z-30 scale-[1.03] shadow-card-hover ring-2 ring-[#0F6B5B]/25'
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
                    </div>
                  </button>
                </div>
              );
            })}
          </motion.div>

          {/* Campus Activity Summary Panel */}
          <div className="absolute right-4 bottom-4 left-4 z-30 rounded-xl border border-[#D7E7DE] bg-white/95 p-3.5 text-left shadow-card-hover backdrop-blur-md md:right-auto md:w-[490px]">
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
                <span className="block text-[11px] text-[#3E5C50]">Active Campus Reports</span>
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
                <span className="block text-[11px] text-[#3E5C50]">Teams Responding</span>
                <span className="text-[18px] font-semibold text-[#051F20]">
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
              className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#D7E7DE] pt-2 text-[11.5px]"
            >
              <div className="min-w-0">
                <span className="font-semibold text-[#051F20]">{selectedMarker.building}:</span>{' '}
                <span className="text-[#3E5C50]">{selectedMarker.detail}</span>
              </div>
              <span className="shrink-0 rounded bg-[#DAF1DE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0F3D36]">
                {selectedMarker.affected}
              </span>
            </motion.div>
          </div>

          {/* Spatial Controls */}
          <div className="absolute top-4 right-4 z-30 flex flex-col gap-1 rounded-lg border border-[#D7E7DE] bg-white p-1 shadow-card">
            <button
              type="button"
              onClick={() => setMapZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in campus map"
              title="Zoom in"
              className="pressable flex h-7 w-7 items-center justify-center rounded text-[#235347] hover:bg-[#EAF4EE] hover:text-[#051F20] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMapZoom((z) => Math.max(0.85, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out campus map"
              title="Zoom out"
              className="pressable flex h-7 w-7 items-center justify-center rounded text-[#235347] hover:bg-[#EAF4EE] hover:text-[#051F20] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1"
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
              className="pressable flex h-7 w-7 items-center justify-center rounded text-[#235347] hover:bg-[#EAF4EE] hover:text-[#051F20] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1"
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
        className="mt-8 w-full rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card sm:p-8"
      >
        <div className="mb-8 flex flex-col items-start justify-between gap-3 md:flex-row md:items-end">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
              FROM REPORT TO RESOLUTION
            </span>
            <h3 className="mt-1 text-[24px] leading-8 font-semibold tracking-[-0.02em] text-[#051F20]">
              See how a Campus Care ticket gets resolved.
            </h3>
            <p className="mt-0.5 text-[14px] text-[#3E5C50]">
              Follow a campus issue from the moment a student reports it to final student
              verification.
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
            <div className="flex-1">
              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-[#CFF5EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F3D36]">
                  <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-[#1CA88A]" />
                  {currentLifecycle.statusBadge}
                </span>
                <span className="inline-flex items-center rounded bg-[#EAF4EE] px-2 py-0.5 text-[11px] font-medium text-[#235347]">
                  Water &amp; Sanitation
                </span>
                <span className="text-[12px] text-[#3E5C50]">· Dormitory A (Floors 3–5)</span>
              </div>

              <h4 className="text-[20px] leading-7 font-semibold tracking-[-0.02em] text-[#051F20]">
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
                className="mt-1.5 min-h-[2.5rem] text-[14px] text-[#3E5C50]"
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
                        className="pressable group flex flex-col rounded-lg text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                      >
                        <div className="flex w-full items-center">
                          <div
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-[background-color,box-shadow,color] duration-200 ${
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
                            <div className="relative h-1 flex-1 overflow-hidden bg-[#D7E7DE]">
                              <div
                                className="h-full origin-left bg-[#0F6B5B] transition-transform duration-250 ease-[var(--ease-out)]"
                                style={{
                                  transform: `scaleX(${stage.step < activeLifecycleStep ? 1 : 0})`,
                                }}
                              />
                            </div>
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
                        <span className="text-[11px] text-[#3E5C50]">{stage.sublabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-4 rounded-lg border border-[#D7E7DE] bg-white p-4 shadow-card sm:grid-cols-3">
                <div>
                  <span className="block text-[11px] font-semibold text-[#3E5C50]">
                    Students Affected
                  </span>
                  <span className="text-[16px] font-semibold text-[#051F20]">120+ Residents</span>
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

            <div className="flex w-full flex-col justify-between rounded-xl border border-[#D7E7DE] bg-white p-4 shadow-card lg:w-80">
              <div>
                <div className="mb-3 flex items-center justify-between border-b border-[#D7E7DE] pb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#051F20]">
                    Recent Updates
                  </span>
                  <span className="text-[11px] font-medium text-[#0F6B5B]">Live Activity</span>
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
                        &ldquo;Temporary water supply arranged for lower floors while repairs
                        continue.&rdquo;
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
                  href="/student/report-issue"
                  className="inline-flex items-center gap-1 rounded-sm text-[11px] font-semibold text-[#0F6B5B] hover:underline"
                >
                  <PlusCircle className="h-3 w-3" aria-hidden="true" />
                  Report an issue
                </Link>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* CAMPUS ISSUE BOARD (DISCOVERY) */}
      <div id="campus-explorer" className="w-full pt-10" aria-labelledby="campus-board-heading">
        <div className="mb-6 flex flex-col justify-between gap-2 md:flex-row md:items-end">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F6B5B]">
              CAMPUS ISSUE BOARD
            </span>
            <h3
              id="campus-board-heading"
              className="mt-1 text-[24px] leading-8 font-semibold tracking-[-0.02em] text-[#051F20]"
            >
              Browse active &amp; recently resolved campus reports.
            </h3>
          </div>
          <p className="text-[13px] text-[#3E5C50]">
            Check existing fixes before submitting a duplicate ticket.
          </p>
        </div>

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
              className="h-11 w-full rounded-lg border border-[#D7E7DE] bg-[#F5F9F7] pr-10 pl-10 text-[14px] text-[#051F20] placeholder:text-[#3E5C50] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear issue search"
                className="pressable absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#3E5C50] hover:bg-[#EAF4EE] hover:text-[#051F20] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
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
                  className={`pressable rounded-full px-3.5 py-1.5 text-[11px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-1 ${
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

        {filteredBoardIssues.length === 0 ? (
          <div
            role="status"
            className="rounded-xl border border-[#D7E7DE] bg-white p-10 text-center shadow-card"
          >
            <p className="text-[15px] font-semibold text-[#051F20]">
              No matching campus reports found
            </p>
            <p className="mt-1 text-[13px] text-[#3E5C50]">
              Try clearing your filter or search terms to view all active Campus Care tickets.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All areas');
              }}
              className="pressable mt-4 rounded-lg bg-[#0F6B5B] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0F3D36] cursor-pointer"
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
                    ? 'bg-[#BFEFD9] text-[#0B2B26]'
                    : card.statusStyle === 'secondary'
                      ? 'bg-[#CFF5EA] text-[#0F3D36]'
                      : 'bg-[#EAF4EE] text-[#235347]';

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
                    className="card-lift flex flex-col justify-between rounded-xl border border-[#D7E7DE] bg-white p-4 shadow-card hover:border-[#8EB69B] hover:shadow-card-hover"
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
                      <h4 className="line-clamp-2 text-[16px] leading-snug font-semibold text-[#051F20]">
                        {card.title}
                      </h4>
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
        )}
      </div>

      {/* SPLIT PREVIEW: STUDENT VERIFICATION & FACILITIES OPERATIONS */}
      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card">
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-[#D7E7DE] pb-3">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-[#0F6B5B]" aria-hidden="true" />
                <h3 className="text-[16px] font-semibold text-[#051F20]">
                  Student Verification Portal
                </h3>
              </div>
              <span className="rounded bg-[#EAF4EE] px-2 py-0.5 text-[11px] font-semibold text-[#235347]">
                Accountability Loop
              </span>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-[#D7E7DE] bg-[#EDF5F0] p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#051F20]">
                    My Reports
                  </span>
                  {demoStudentVerified && (
                    <button
                      type="button"
                      onClick={() => setDemoStudentVerified(false)}
                      className="pressable inline-flex items-center gap-1 rounded-sm text-[11px] font-medium text-[#0F6B5B] hover:underline cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Reset demo
                    </button>
                  )}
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
                      <span className="text-[11px] text-[#3E5C50]">Work completed today</span>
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
                        className="pressable rounded-lg bg-[#0F6B5B] px-3 py-1 text-[11px] font-semibold text-white shadow-xs hover:bg-[#0F3D36] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B5B] focus-visible:ring-offset-2"
                      >
                        Verify resolution
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#D7E7DE] pt-3 text-[12px] text-[#3E5C50]">
            <span>Students confirm the fix before closure</span>
            <Link href="/student/report-issue" className="font-semibold text-[#0F6B5B] hover:underline">
              Open Student Care →
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#D7E7DE] bg-white p-6 shadow-card">
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-[#D7E7DE] pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-5 w-5 text-[#0F6B5B]" aria-hidden="true" />
                <h3 className="text-[16px] font-semibold text-[#051F20]">
                  Union &amp; Facilities Coordination
                </h3>
              </div>
              <span className="rounded bg-[#EAF4EE] px-2 py-0.5 text-[11px] font-semibold text-[#235347]">
                SLA Backed
              </span>
            </div>

            <div className="space-y-2 rounded-xl border border-[#D7E7DE] bg-[#EDF5F0] p-4 text-[12.5px]">
              <div className="flex items-center justify-between rounded-lg border border-[#D7E7DE] bg-white p-2.5 shadow-2xs">
                <div>
                  <span className="font-semibold text-[#BE123C]">[P1] Water supply</span>
                  <span className="ml-1 text-[#3E5C50]">· Dorm A</span>
                </div>
                <span className="rounded bg-[#CFF5EA] px-2 py-0.5 text-[11px] font-semibold text-[#0F3D36]">
                  In progress
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#D7E7DE] bg-white p-2.5 shadow-2xs">
                <div>
                  <span className="font-semibold text-[#0F6B5B]">[P2] Projector</span>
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

          <div className="mt-5 flex items-center justify-between border-t border-[#D7E7DE] pt-3 text-[12px] text-[#3E5C50]">
            <span>Direct routing to campus departments</span>
            <span className="font-semibold text-[#0F6B5B]">Full SLA visibility</span>
          </div>
        </div>
      </div>
    </section>
  );
}
