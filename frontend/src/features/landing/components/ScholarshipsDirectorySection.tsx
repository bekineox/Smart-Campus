'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Calendar,
  CheckCircle2,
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

const DEFAULT_SCHOLARSHIPS_DIR = {
  eyebrow: 'Pathways Directory · /services/scholarships-internships',
  headline: 'Funded pathways for AMU students.',
};

function getOpportunityBadgeClasses(status: StudentOpportunityItem['statusLabel']): string {
  switch (status) {
    case 'Open for Applications':
      return 'bg-[#DEF7E8] text-[var(--accent-signal-foreground)]';
    case 'Closing Soon':
      return 'bg-[#FFEDE3] text-[var(--accent-signal-foreground)]';
    case 'Upcoming Cycle':
      return 'bg-background text-foreground';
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

  const [activeOpportunity, setActiveOpportunity] = useState<StudentOpportunityItem | null>(null);
  const [endorseName, setEndorseName] = useState('');
  const [endorseStudentId, setEndorseStudentId] = useState('');
  const [endorseConfirmation, setEndorseConfirmation] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!activeOpportunity) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveOpportunity(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeOpportunity]);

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
    setEndorseConfirmation(null);
  };

  const handleEndorsementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOpportunity || !endorseName.trim() || !endorseStudentId.trim()) return;

    const cleanName = endorseName.trim();
    const cleanId = endorseStudentId.trim().toUpperCase();
    setEndorseConfirmation(
      `Endorsement request queued for ${cleanName} (${cleanId}) for ${activeOpportunity.title}. Pickup notice will be sent within 48 hours.`
    );

    if (typeof fetch === 'function') {
      void fetch('/api/public/union-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'endorsement-request',
          opportunitySlugOrId: activeOpportunity.id,
          studentName: cleanName,
          studentIdCode: cleanId,
        }),
      }).catch(() => {});
    }
  };

  return (
    <section
      id="opportunities-directory"
      aria-labelledby="opportunities-dir-heading"
      className="border-b border-border bg-background py-16 text-foreground md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        {/* Heading + Search / Eligibility */}
        <div className="flex flex-col justify-between gap-6 border-b border-border pb-8 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <span className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[var(--accent-signal-foreground)]">
              {dirBlock.eyebrow}
            </span>
            <h2
              id="opportunities-dir-heading"
              className="mt-1.5 text-[28px] leading-[34px] font-medium tracking-[-0.015em] text-foreground md:text-[40px] md:leading-[46px]"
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
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="opportunity-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search grant, sponsor, field..."
                className="w-full rounded-md border border-border bg-white py-2 pr-3 pl-9 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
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
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-[14px] text-foreground focus:border-[var(--accent-signal)] focus:outline-none"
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
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Opportunity categories">
            <button
              type="button"
              aria-pressed={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                activeCategory === 'all'
                  ? 'bg-[#09090D] text-white'
                  : 'bg-white text-foreground hover:bg-[#E4E4E7]'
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
                className={`rounded-md px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                  activeCategory === category
                    ? 'bg-[#09090D] text-white'
                    : 'bg-white text-foreground hover:bg-[#E4E4E7]'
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
            className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.6px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
              savedOnly
                ? 'border-foreground/25 bg-[#09090D] text-[var(--accent-signal)]'
                : 'border-border bg-white text-foreground hover:border-[var(--accent-signal)]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saved ({savedIds.length})</span>
          </button>
        </div>

        {/* Results Grid */}
        <div className="mt-5 flex items-center justify-between text-[13px] text-muted-foreground">
          <span>
            Showing {filteredItems.length}{' '}
            {filteredItems.length === 1 ? 'opportunity' : 'opportunities'}
          </span>
          {(searchQuery || activeCategory !== 'all' || eligibility !== 'all' || savedOnly) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-signal-foreground)] hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        {filteredItems.length === 0 ? (
          <div
            role="status"
            className="mt-6 rounded-md border border-border bg-white px-6 py-12 text-center"
          >
            <p className="text-[22px] text-foreground">
              No scholarships or internships match your selection.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="pressable mt-4 inline-flex rounded-md bg-primary px-5 py-2.5 text-[13px] font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground cursor-pointer"
            >
              Show All Pathways
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {filteredItems.map((item) => {
              const isSaved = savedIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-md border border-border bg-card p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.9px] text-[var(--accent-signal-foreground)]">
                        {item.category} · {item.eligibility}
                      </span>
                      <span
                        className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.7px] ${getOpportunityBadgeClasses(item.statusLabel)}`}
                      >
                        {item.statusLabel}
                      </span>
                    </div>

                    <h3 className="mt-2 text-[22px] leading-[28px] font-medium text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[13px] font-medium text-[var(--accent-signal-foreground)]">{item.sponsor}</p>
                    <p className="mt-2.5 text-[14px] leading-[22px] text-muted-foreground">
                      {item.summary}
                    </p>
                  </div>

                  <div className="border-t border-border pt-4">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
                      <span className="font-semibold">{item.fundingOrStipend}</span>
                      <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[var(--accent-signal-foreground)]" aria-hidden="true" />
                        Deadline: {item.deadlineLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openModal(item)}
                        className="pressable rounded-md bg-primary px-5 py-2.5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary hover:text-primary-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)]"
                      >
                        View Requirements &amp; Apply Guide
                      </button>

                      <button
                        type="button"
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                        onClick={() => toggleSave(item.id)}
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-md border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-signal)] ${
                          isSaved
                            ? 'border-[var(--accent-signal)] bg-[#FFEDE3] text-[var(--accent-signal-foreground)]'
                            : 'border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground'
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
      {activeOpportunity && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="opp-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090D]/80 p-4 backdrop-blur-xs"
          onClick={() => setActiveOpportunity(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-border bg-card p-6 text-foreground shadow-2xl md:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[1px] text-[var(--accent-signal-foreground)]">
                  {activeOpportunity.category} · Deadline {activeOpportunity.deadlineLabel}
                </span>
                <h3
                  id="opp-modal-title"
                  className="mt-1 text-[24px] leading-[30px] font-medium text-foreground"
                >
                  {activeOpportunity.title}
                </h3>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Close opportunity requirements"
                onClick={() => setActiveOpportunity(null)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <p className="text-[14px] leading-[22px] text-muted-foreground">
                {activeOpportunity.summary}
              </p>

              <div className="rounded-md border border-border bg-background p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.8px] text-[var(--accent-signal-foreground)]">
                  Application Checklist
                </p>
                <ul className="mt-2 space-y-1.5 text-[14px] text-foreground">
                  {activeOpportunity.checklist.map((step) => (
                    <li key={step} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-signal-foreground)]"
                        aria-hidden="true"
                      />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 border-t border-border pt-2.5 text-[13px] text-muted-foreground">
                  {activeOpportunity.endorsementNote}
                </p>
              </div>

              <form onSubmit={handleEndorsementSubmit} className="space-y-3 border-t border-border pt-4">
                <p className="text-[13px] font-semibold text-foreground">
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
                      value={endorseName}
                      onChange={(e) => setEndorseName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-[14px] focus:border-[var(--accent-signal)] focus:outline-none"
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
                      value={endorseStudentId}
                      onChange={(e) => setEndorseStudentId(e.target.value)}
                      placeholder="AMU Student ID (e.g. AMU/1234/16)"
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-[14px] focus:border-[var(--accent-signal)] focus:outline-none"
                    />
                  </div>
                </div>

                {endorseConfirmation && (
                  <p
                    role="status"
                    className="rounded-md bg-[#DEF7E8] p-3 text-[13px] text-[var(--accent-signal-foreground)]"
                  >
                    {endorseConfirmation}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="pressable rounded-md bg-primary px-6 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-[var(--primary-hover)] cursor-pointer"
                  >
                    Submit Endorsement Request
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
