'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Calendar,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  EligibilityLevel,
  OPPORTUNITY_CATEGORIES,
  STUDENT_OPPORTUNITIES,
  StudentOpportunityItem,
} from '../services-data';
import { mergeOpportunitiesWithCms, useUnionBlock, useUnionContent } from '../useUnionContent';
import { readUrlSearchParam, syncUrlSearchParams } from '../url-query-helpers';
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalTitle,
} from '@/components/ui/modal';

const SAVED_OPPS_STORAGE_KEY = 'amu_saved_opportunities_v1';

function getDeadlineCountdown(deadlineLabel: string): string | null {
  const parsed = Date.parse(deadlineLabel);
  if (Number.isNaN(parsed)) return null;
  const msPerDay = 1000 * 60 * 60 * 24;
  const diffDays = Math.ceil((parsed - Date.now()) / msPerDay);
  if (diffDays < 0 || diffDays > 60) return null;
  if (diffDays === 0) return 'Closes today';
  if (diffDays === 1) return 'Closes tomorrow';
  return `${diffDays}d left`;
}

const DEFAULT_SCHOLARSHIPS_DIR = {
  eyebrow: 'Pathways Directory · /services/scholarships-internships',
  headline: 'Funded pathways for AMU students.',
};

function getOpportunityBadgeClasses(status: StudentOpportunityItem['statusLabel']): string {
  switch (status) {
    case 'Open for Applications':
      return 'bg-[#DEF7E8] text-[#364B41]';
    case 'Closing Soon':
      return 'bg-[#FFEDE3] text-[#83542C]';
    case 'Upcoming Cycle':
      return 'bg-[#F4F0E8] text-[#142438]';
  }
}

export function ScholarshipsDirectorySection() {
  const { opportunities: liveOpportunities } = useUnionContent();
  const dirBlock = useUnionBlock('services-scholarships', 'directory', DEFAULT_SCHOLARSHIPS_DIR);
  const allOpportunities = useMemo(
    () => mergeOpportunitiesWithCms(STUDENT_OPPORTUNITIES, liveOpportunities),
    [liveOpportunities]
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [eligibility, setEligibility] = useState<'all' | EligibilityLevel>('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [urlHydrated, setUrlHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_OPPS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedIds(parsed.filter((item): item is string => typeof item === 'string'));
        }
      }
    } catch {
      // Ignore storage restrictions
    } finally {
      setStorageReady(true);
    }

    const q = readUrlSearchParam('q');
    const cat = readUrlSearchParam('cat');
    const elig = readUrlSearchParam('elig');
    const saved = readUrlSearchParam('saved');
    if (q) setSearchQuery(q);
    if (cat) setActiveCategory(cat);
    if (elig === 'All Students' || elig === 'Undergraduate' || elig === 'Postgraduate') {
      setEligibility(elig);
    }
    if (saved === '1') setSavedOnly(true);
    setUrlHydrated(true);
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(SAVED_OPPS_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore quota errors
    }
  }, [storageReady, savedIds]);

  useEffect(() => {
    if (!urlHydrated) return;
    syncUrlSearchParams({
      q: searchQuery.trim() || null,
      cat: activeCategory,
      elig: eligibility,
      saved: savedOnly ? '1' : null,
    });
  }, [urlHydrated, searchQuery, activeCategory, eligibility, savedOnly]);

  const [activeOpportunity, setActiveOpportunity] = useState<StudentOpportunityItem | null>(null);
  const [endorseName, setEndorseName] = useState('');
  const [endorseStudentId, setEndorseStudentId] = useState('');
  const [isSubmittingEndorse, setIsSubmittingEndorse] = useState(false);
  const [endorseError, setEndorseError] = useState<string | null>(null);
  const [endorseConfirmation, setEndorseConfirmation] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allOpportunities.filter((item) => {
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.sponsor.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
      const matchesEligibility = eligibility === 'all' || item.eligibility === eligibility;
      const matchesSaved = !savedOnly || savedIds.includes(item.id);
      return matchesQuery && matchesCategory && matchesEligibility && matchesSaved;
    });
  }, [allOpportunities, searchQuery, activeCategory, eligibility, savedOnly, savedIds]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetFilters = () => {
    setSearchQuery('');
    setActiveCategory('all');
    setEligibility('all');
    setSavedOnly(false);
  };

  const openModal = (item: StudentOpportunityItem) => {
    setActiveOpportunity(item);
    setEndorseError(null);
    setEndorseConfirmation(null);
  };

  const handleEndorsementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOpportunity || isSubmittingEndorse) return;

    const cleanName = endorseName.trim();
    const cleanId = endorseStudentId.trim().toUpperCase();
    if (cleanName.length < 2) {
      setEndorseError('Please enter your full name.');
      return;
    }
    if (cleanId.length < 3) {
      setEndorseError('Please enter your valid AMU Student ID.');
      return;
    }

    setEndorseError(null);
    setEndorseConfirmation(null);
    setIsSubmittingEndorse(true);

    try {
      const res = await fetch('/api/public/union-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'endorsement-request',
          opportunitySlugOrId: activeOpportunity.id,
          opportunityTitle: activeOpportunity.title,
          studentName: cleanName,
          studentIdCode: cleanId,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        message?: string;
        errors?: Array<{ message?: string }>;
        alreadyRequested?: boolean;
      };

      if (!res.ok) {
        const fieldError = Array.isArray(payload.errors)
          ? payload.errors[0]?.message
          : undefined;
        throw new Error(
          fieldError || payload.message || 'Unable to submit endorsement request.'
        );
      }

      setEndorseConfirmation(
        payload.alreadyRequested
          ? `An endorsement request for ${cleanId} is already on file for ${activeOpportunity.title}.`
          : `Endorsement request queued for ${cleanName} (${cleanId}) for ${activeOpportunity.title}. Pickup notice will be sent within 48 hours.`
      );
      setEndorseName('');
      setEndorseStudentId('');
    } catch (err) {
      setEndorseError(
        err instanceof Error ? err.message : 'Unable to submit endorsement request.'
      );
    } finally {
      setIsSubmittingEndorse(false);
    }
  };

  return (
    <section
      id="opportunities-directory"
      aria-labelledby="opportunities-dir-heading"
      className="border-b border-[#E6E2DA] bg-[#F4F0E8] py-16 text-[#142438] md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        {/* Heading + Search / Eligibility */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#E6E2DA] pb-8 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
              {dirBlock.eyebrow}
            </span>
            <h2
              id="opportunities-dir-heading"
              className="mt-1.5 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-[#142438] md:text-[40px] md:leading-[46px]"
            >
              {dirBlock.headline}
            </h2>
          </div>

          <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 lg:w-auto">
            <div className="relative">
              <label htmlFor="opportunity-search" className="sr-only">
                Search scholarships or internships
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]"
                aria-hidden="true"
              />
              <input
                id="opportunity-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search grant, sponsor, field..."
                className="w-full rounded-md border border-[#E6E2DA] bg-white py-2 pr-3 pl-9 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="opportunity-eligibility" className="sr-only">
                Filter by student eligibility
              </label>
              <select
                id="opportunity-eligibility"
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value as 'all' | EligibilityLevel)}
                className="w-full rounded-md border border-[#E6E2DA] bg-white px-3 py-2 text-[14px] text-[#142438] focus:border-[#B98256] focus:outline-none"
              >
                <option value="all">All Eligibility Levels</option>
                <option value="All Students">All Students</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Postgraduate">Postgraduate</option>
              </select>
            </div>
          </div>
        </div>

        {/* Filter Pills + Saved Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E2DA] py-5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Opportunity categories">
            <button
              type="button"
              aria-pressed={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                activeCategory === 'all'
                  ? 'bg-[#142438] text-white'
                  : 'bg-white text-[#142438] hover:bg-[#E6E2DA]'
              }`}
            >
              All Pathways
            </button>
            {OPPORTUNITY_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
                className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                  activeCategory === category
                    ? 'bg-[#142438] text-white'
                    : 'bg-white text-[#142438] hover:bg-[#E6E2DA]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
              savedOnly
                ? 'border-[#142438] bg-[#142438] text-[#B98256]'
                : 'border-[#E6E2DA] bg-white text-[#142438] hover:border-[#B98256]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saved ({savedIds.length})</span>
          </button>
        </div>

        {/* Results Grid */}
        <div className="mt-5 flex items-center justify-between text-[13px] text-[#667085]">
          <span>
            Showing {filteredItems.length}{' '}
            {filteredItems.length === 1 ? 'opportunity' : 'opportunities'}
          </span>
          {(searchQuery || activeCategory !== 'all' || eligibility !== 'all' || savedOnly) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-[#83542C] hover:text-[#142438] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        {filteredItems.length === 0 ? (
          <div
            role="status"
            className="mt-6 rounded-md border border-[#E6E2DA] bg-white px-6 py-12 text-center"
          >
            <p className="text-[22px] text-[#142438]">
              No scholarships or internships match your selection.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="pressable mt-4 inline-flex rounded-md bg-[#142438] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#B98256] hover:text-[#142438] cursor-pointer"
            >
              Show All Pathways
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {filteredItems.map((item) => {
              const isSaved = savedIds.includes(item.id);
              const countdown = getDeadlineCountdown(item.deadlineLabel);
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-md border border-[#E6E2DA] bg-white p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold uppercase tracking-[0.9px] text-[#83542C]">
                        {item.category} · {item.eligibility}
                      </span>
                      <span
                        className={`rounded-md px-2.5 py-0.5 text-[12px] font-semibold uppercase tracking-[0.7px] ${getOpportunityBadgeClasses(item.statusLabel)}`}
                      >
                        {item.statusLabel}
                      </span>
                    </div>

                    <h3 className="mt-2 text-[22px] leading-[28px] font-medium text-[#142438]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[13px] font-medium text-[#364B41]">{item.sponsor}</p>
                    <p className="mt-2.5 text-[14px] leading-[22px] text-[#667085]">
                      {item.summary}
                    </p>
                  </div>

                  <div className="border-t border-[#E6E2DA] pt-4">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#223146]">
                      <span className="font-semibold">{item.fundingOrStipend}</span>
                      <span className="inline-flex items-center gap-1.5 text-[#667085] tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#83542C]" aria-hidden="true" />
                        <span>Deadline: {item.deadlineLabel}</span>
                        {countdown && (
                          <span className="rounded bg-[#FFEDE3] px-1.5 py-0.5 text-[11px] font-semibold text-[#83542C]">
                            {countdown}
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openModal(item)}
                        className="pressable rounded-md bg-[#142438] px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[#B98256] hover:text-[#142438] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256]"
                      >
                        View Requirements &amp; Apply Guide
                      </button>

                      <button
                        type="button"
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                        onClick={() => toggleSave(item.id)}
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-md border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98256] ${
                          isSaved
                            ? 'border-[#B98256] bg-[#FFEDE3] text-[#83542C]'
                            : 'border-[#E6E2DA] text-[#667085] hover:border-[#142438] hover:text-[#142438]'
                        }`}
                      >
                        <Bookmark className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Opportunity Details & Endorsement Request Modal */}
      <Modal
        open={Boolean(activeOpportunity)}
        onOpenChange={(open) => {
          if (!open) setActiveOpportunity(null);
        }}
      >
        {activeOpportunity && (
          <ModalContent
            variant="bare"
            backdropClassName="bg-[#0B1C30]/80 backdrop-blur-xs"
            className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-[#E6E2DA] bg-white p-6 text-[#142438] shadow-2xl outline-none md:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6E2DA] pb-4">
              <div>
                <span className="text-[12px] font-semibold uppercase tracking-[1px] text-[#83542C]">
                  {activeOpportunity.category} · Deadline {activeOpportunity.deadlineLabel}
                </span>
                <ModalTitle
                  id="opp-modal-title"
                  className="mt-1 text-[24px] leading-[30px] font-medium text-[#142438]"
                >
                  {activeOpportunity.title}
                </ModalTitle>
              </div>
              <ModalClose
                aria-label="Close opportunity requirements"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#667085] hover:bg-[#F4F0E8] hover:text-[#142438]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </ModalClose>
            </div>

            <div className="mt-5 space-y-4">
              <p className="text-[14px] leading-[22px] text-[#223146]">
                {activeOpportunity.summary}
              </p>

              <div className="rounded-md border border-[#E6E2DA] bg-[#F4F0E8] p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.8px] text-[#364B41]">
                  Application Checklist
                </p>
                <ul className="mt-2 space-y-1.5 text-[14px] text-[#142438]">
                  {activeOpportunity.checklist.map((step) => (
                    <li key={step} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#364B41]"
                        aria-hidden="true"
                      />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 border-t border-[#E6E2DA] pt-2.5 text-[13px] text-[#667085]">
                  {activeOpportunity.endorsementNote}
                </p>
              </div>

              <form onSubmit={handleEndorsementSubmit} noValidate className="space-y-3 border-t border-[#E6E2DA] pt-4">
                <p className="text-[13px] font-semibold text-[#142438]">
                  Request Student Union Endorsement / Advisory Slot
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="endorse-name" className="sr-only">
                      Your Full Name
                    </label>
                    <input
                      id="endorse-name"
                      type="text"
                      required
                      disabled={isSubmittingEndorse}
                      value={endorseName}
                      onChange={(e) => setEndorseName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-md border border-[#E6E2DA] bg-[#F4F0E8] px-3 py-2 text-[14px] focus:border-[#B98256] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label htmlFor="endorse-id" className="sr-only">
                      AMU Student ID
                    </label>
                    <input
                      id="endorse-id"
                      type="text"
                      required
                      disabled={isSubmittingEndorse}
                      value={endorseStudentId}
                      onChange={(e) => setEndorseStudentId(e.target.value)}
                      placeholder="AMU Student ID (e.g. AMU/1234/16)"
                      className="w-full rounded-md border border-[#E6E2DA] bg-[#F4F0E8] px-3 py-2 text-[14px] focus:border-[#B98256] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                </div>

                {endorseError && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-[13px] text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{endorseError}</span>
                  </p>
                )}

                {endorseConfirmation && (
                  <p
                    role="status"
                    className="rounded-md bg-[#DEF7E8] p-3 text-[13px] text-[#364B41]"
                  >
                    {endorseConfirmation}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmittingEndorse}
                    className="pressable inline-flex items-center gap-2 rounded-md bg-[#B98256] px-6 py-2.5 text-[14px] font-medium text-[#142438] hover:bg-[#83542C] hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmittingEndorse && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {isSubmittingEndorse ? 'Submitting...' : 'Submit Endorsement Request'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </ModalContent>
        )}
      </Modal>
    </section>
  );
}
