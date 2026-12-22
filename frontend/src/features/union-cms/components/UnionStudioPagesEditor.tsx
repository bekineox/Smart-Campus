'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  FileText,
  History,
  Loader2,
  Monitor,
  RotateCcw,
  Save,
  Smartphone,
} from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/providers/toast-provider';
import {
  CmsPageBlockRecord,
  cmsJsonRequest,
} from '@/features/union-cms/client-api';
import {
  PageSectionDefault,
  STUDIO_EDITABLE_PAGE_SECTIONS,
} from '@/features/union-cms/catalog-defaults';
import { StudioPhotoField } from '@/features/union-cms/components/StudioPhotoField';
import { SectionMetaEditor } from '@/features/union-cms/components/SectionMetaEditor';
import {
  StudioEmptyState,
  StudioListSkeleton,
  StudioRichTextarea,
  StudioSearchInput,
  StudioSegmentedFilter,
  StudioWorkspaceNav,
} from '@/features/union-cms/components/StudioUiPrimitives';
import {
  type StudioRefreshSource,
  useStudioAutoRefresh,
} from '@/features/union-cms/hooks/use-studio-auto-refresh';
import type { LiveBlockMeta } from '@/features/landing/useUnionContent';
import { cn } from '@/lib/utils';

export interface UnionStudioPagesEditorProps {
  initialPageKey?: string;
  relatedPageKeys?: readonly string[];
  lockPageFilter?: boolean;
  pageTitle?: string;
  pageSubtitle?: string;
  companionLinks?: ReadonlyArray<{ href: string; label: string }>;
  embedded?: boolean;
}

const PAGE_COMPANION_LINKS: Record<string, ReadonlyArray<{ href: string; label: string }>> = {
  about: [{ href: '/union-studio/leadership', label: 'Manage Leadership Roster' }],
  activities: [{ href: '/union-studio/activities', label: 'Manage Events & RSVPs' }],
  'activities-past': [{ href: '/union-studio/activities', label: 'Manage Events & Archive' }],
  news: [{ href: '/union-studio/news', label: 'Manage Newsroom Dispatches' }],
  'community-clubs': [
    { href: '/union-studio/clubs', label: 'Manage Club Directory' },
    { href: '/union-studio/clubs?tab=president', label: 'Edit Clubs President Profile' },
  ],
  'services-scholarships': [
    { href: '/union-studio/opportunities', label: 'Manage Scholarships & Endorsements' },
  ],
};

interface BlockFormState {
  eyebrow: string;
  headline: string;
  subheadline: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  meta: LiveBlockMeta;
}

function mergeDefaultAndSavedMeta(
  defMeta?: LiveBlockMeta,
  savedMeta?: Record<string, unknown> | null,
): LiveBlockMeta {
  const base = defMeta ? structuredClone(defMeta) : {};
  if (!savedMeta) return base;
  return {
    ...base,
    ...(savedMeta as Partial<LiveBlockMeta>),
    items:
      Array.isArray(savedMeta.items) && savedMeta.items.length > 0
        ? (savedMeta.items as LiveBlockMeta['items'])
        : base.items,
  };
}

function toFormState(
  def: PageSectionDefault,
  saved?: CmsPageBlockRecord | null,
): BlockFormState {
  return {
    eyebrow: saved?.eyebrow ?? def.eyebrow,
    headline: saved?.headline ?? def.headline,
    subheadline: saved?.subheadline ?? def.subheadline,
    body: saved?.body ?? def.body,
    ctaLabel: saved?.ctaLabel ?? def.ctaLabel,
    ctaHref: saved?.ctaHref ?? def.ctaHref,
    secondaryCtaLabel: saved?.secondaryCtaLabel ?? def.secondaryCtaLabel ?? '',
    secondaryCtaHref: saved?.secondaryCtaHref ?? def.secondaryCtaHref ?? '',
    imageUrl: saved?.imageUrl ?? def.imageUrl,
    imagePublicId: saved?.imagePublicId ?? null,
    imageAlt: saved?.imageAlt ?? def.imageAlt,
    meta: mergeDefaultAndSavedMeta(def.meta, saved?.metaJson),
  };
}

export function UnionStudioPagesEditor({
  initialPageKey,
  relatedPageKeys,
  lockPageFilter = false,
  pageTitle = 'Pages & Photos',
  pageSubtitle = 'Edit hero photography, headlines, and calls to action across all public Student Union pages',
  companionLinks = [],
  embedded = false,
}: UnionStudioPagesEditorProps) {
  const toast = useToast();

  const scopedSections = useMemo(() => {
    if (relatedPageKeys && relatedPageKeys.length > 0) {
      const allowed = new Set(relatedPageKeys);
      const matches = STUDIO_EDITABLE_PAGE_SECTIONS.filter((sec) => allowed.has(sec.pageKey));
      if (matches.length > 0) return matches;
    }
    if (lockPageFilter && initialPageKey) {
      const matches = STUDIO_EDITABLE_PAGE_SECTIONS.filter((sec) => sec.pageKey === initialPageKey);
      if (matches.length > 0) return matches;
    }
    return STUDIO_EDITABLE_PAGE_SECTIONS;
  }, [initialPageKey, lockPageFilter, relatedPageKeys]);

  const initialDefault = useMemo(() => {
    if (initialPageKey) {
      const match = scopedSections.find((sec) => sec.pageKey === initialPageKey);
      if (match) return match;
    }
    return scopedSections[0] ?? STUDIO_EDITABLE_PAGE_SECTIONS[0];
  }, [initialPageKey, scopedSections]);

  const [savedBlocks, setSavedBlocks] = useState<CmsPageBlockRecord[]>([]);
  const [selectedKey, setSelectedKey] = useState(
    `${initialDefault.pageKey}:${initialDefault.sectionKey}`,
  );
  const [form, setForm] = useState<BlockFormState>(() =>
    toFormState(initialDefault, null),
  );
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(toFormState(initialDefault, null)),
  );
  const [undoHistory, setUndoHistory] = useState<Record<string, BlockFormState>>({});
  const [pendingSwitchDef, setPendingSwitchDef] = useState<PageSectionDefault | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pageFilter, setPageFilter] = useState<string>(() => {
    if (relatedPageKeys && relatedPageKeys.length > 1) return 'all';
    return initialPageKey ?? 'all';
  });
  const [statusFilter, setStatusFilter] = useState<'all' | 'custom' | 'default'>('all');
  const [showPreview, setShowPreview] = useState(true);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const isDirty = useMemo(() => JSON.stringify(form) !== savedSnapshot, [form, savedSnapshot]);
  const isDirtyRef = useRef(isDirty);

  const selectedDefault =
    scopedSections.find((s) => `${s.pageKey}:${s.sectionKey}` === selectedKey) ??
    STUDIO_EDITABLE_PAGE_SECTIONS.find((s) => `${s.pageKey}:${s.sectionKey}` === selectedKey) ??
    initialDefault;
  const selectedDefaultRef = useRef(selectedDefault);

  useEffect(() => {
    isDirtyRef.current = isDirty;
    selectedDefaultRef.current = selectedDefault;
  }, [isDirty, selectedDefault]);

  const matchedSaved =
    savedBlocks.find(
      (b) =>
        b.pageKey === selectedDefault.pageKey &&
        b.sectionKey === selectedDefault.sectionKey,
    ) ?? null;

  const loadBlocks = useCallback(
    async (source: 'initial' | StudioRefreshSource = 'initial') => {
      try {
        const data = await cmsJsonRequest<{ blocks: CmsPageBlockRecord[] }>('/api/union-cms/blocks');
        setSavedBlocks(data.blocks);
        if (source === 'initial' || !isDirtyRef.current) {
          const currentTarget =
            source === 'initial' ? initialDefault : selectedDefaultRef.current;
          const match =
            data.blocks.find(
              (b) =>
                b.pageKey === currentTarget.pageKey &&
                b.sectionKey === currentTarget.sectionKey,
            ) ?? null;
          const nextForm = toFormState(currentTarget, match);
          setForm(nextForm);
          setSavedSnapshot(JSON.stringify(nextForm));
        }
      } catch (err) {
        if (source !== 'auto') {
          toast.error(err instanceof Error ? err.message : 'Unable to load saved page blocks');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [initialDefault, toast],
  );

  useEffect(() => {
    void loadBlocks('initial');
  }, [loadBlocks]);

  const autoRefresh = useStudioAutoRefresh({
    onRefresh: (source) => loadBlocks(source),
    pauseWhen: isSaving || isDirty,
    initialSynced: !isLoading,
  });

  const uniquePages = useMemo(() => {
    const map = new Map<string, string>();
    for (const sec of scopedSections) {
      if (!map.has(sec.pageKey)) {
        map.set(sec.pageKey, sec.pageLabel);
      }
    }
    return Array.from(map.entries()).map(([pageKey, pageLabel]) => ({ pageKey, pageLabel }));
  }, [scopedSections]);

  const scopedSavedCount = useMemo(() => {
    const allowed = new Set(scopedSections.map((s) => `${s.pageKey}:${s.sectionKey}`));
    return savedBlocks.filter((b) => allowed.has(`${b.pageKey}:${b.sectionKey}`)).length;
  }, [savedBlocks, scopedSections]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedSections.filter((sec) => {
      if (pageFilter !== 'all' && sec.pageKey !== pageFilter) return false;
      const isCustomized = savedBlocks.some(
        (b) => b.pageKey === sec.pageKey && b.sectionKey === sec.sectionKey,
      );
      if (statusFilter === 'custom' && !isCustomized) return false;
      if (statusFilter === 'default' && isCustomized) return false;
      if (!q) return true;
      return (
        sec.pageLabel.toLowerCase().includes(q) ||
        sec.sectionLabel.toLowerCase().includes(q) ||
        sec.pageKey.toLowerCase().includes(q) ||
        sec.publicHref.toLowerCase().includes(q)
      );
    });
  }, [scopedSections, savedBlocks, pageFilter, searchQuery, statusFilter]);

  const applySelectSection = useCallback(
    (def: PageSectionDefault) => {
      setSelectedKey(`${def.pageKey}:${def.sectionKey}`);
      const match =
        savedBlocks.find(
          (b) => b.pageKey === def.pageKey && b.sectionKey === def.sectionKey,
        ) ?? null;
      const nextForm = toFormState(def, match);
      setForm(nextForm);
      setSavedSnapshot(JSON.stringify(nextForm));
    },
    [savedBlocks],
  );

  const handleSelectSection = (def: PageSectionDefault) => {
    if (`${def.pageKey}:${def.sectionKey}` === selectedKey) return;
    if (isDirty) {
      setPendingSwitchDef(def);
      return;
    }
    applySelectSection(def);
  };

  const saveFormState = useCallback(
    async (targetForm: BlockFormState, recordUndo = true) => {
      setIsSaving(true);
      const currentKey = `${selectedDefault.pageKey}:${selectedDefault.sectionKey}`;
      try {
        if (recordUndo) {
          const previousForm = toFormState(selectedDefault, matchedSaved);
          setUndoHistory((prev) => ({ ...prev, [currentKey]: previousForm }));
        }
        const metaKeys = Object.keys(targetForm.meta ?? {});
        const payload = {
          pageKey: selectedDefault.pageKey,
          sectionKey: selectedDefault.sectionKey,
          eyebrow: targetForm.eyebrow || null,
          headline: targetForm.headline || null,
          subheadline: targetForm.subheadline || null,
          body: targetForm.body || null,
          ctaLabel: targetForm.ctaLabel || null,
          ctaHref: targetForm.ctaHref || null,
          secondaryCtaLabel: targetForm.secondaryCtaLabel || null,
          secondaryCtaHref: targetForm.secondaryCtaHref || null,
          imageUrl: targetForm.imageUrl || null,
          imagePublicId: targetForm.imagePublicId ?? null,
          imageAlt: targetForm.imageAlt || null,
          metaJson: metaKeys.length > 0 ? (targetForm.meta as Record<string, unknown>) : null,
        };
        const res = await cmsJsonRequest<{ block: CmsPageBlockRecord }>(
          '/api/union-cms/blocks',
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          },
        );
        setSavedBlocks((prev) => {
          const filtered = prev.filter((b) => b.id !== res.block.id);
          return [...filtered, res.block];
        });
        setSavedSnapshot(JSON.stringify(targetForm));
        toast.success(`Saved ${selectedDefault.pageLabel} — ${selectedDefault.sectionLabel}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to save page changes');
      } finally {
        setIsSaving(false);
      }
    },
    [matchedSaved, selectedDefault, toast],
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveFormState(form, true);
  };

  const handleUndoLastSave = async () => {
    const previous = undoHistory[selectedKey];
    if (!previous) return;
    setForm(previous);
    await saveFormState(previous, false);
    setUndoHistory((prev) => {
      const next = { ...prev };
      delete next[selectedKey];
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!isSaving) {
          formRef.current?.requestSubmit();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSaving]);

  const handleReset = async () => {
    setIsSaving(true);
    try {
      await cmsJsonRequest(
        `/api/union-cms/blocks?pageKey=${encodeURIComponent(selectedDefault.pageKey)}&sectionKey=${encodeURIComponent(selectedDefault.sectionKey)}`,
        { method: 'DELETE' },
      );
      setSavedBlocks((prev) =>
        prev.filter(
          (b) =>
            !(
              b.pageKey === selectedDefault.pageKey &&
              b.sectionKey === selectedDefault.sectionKey
            ),
        ),
      );
      const resetForm = toFormState(selectedDefault, null);
      setForm(resetForm);
      setSavedSnapshot(JSON.stringify(resetForm));
      setResetOpen(false);
      toast.success('Section reset to built-in editorial defaults');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reset section');
    } finally {
      setIsSaving(false);
    }
  };

  const showPageDropdown = !lockPageFilter || uniquePages.length > 1;

  const activeCompanionLinks = useMemo(() => {
    if (embedded) return [];
    if (companionLinks.length > 0) return companionLinks;
    return PAGE_COMPANION_LINKS[selectedDefault.pageKey] ?? [];
  }, [companionLinks, embedded, selectedDefault.pageKey]);

  const editorGrid = (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Section Picker (4 cols) */}
          <aside className="rounded-lg border border-border bg-card p-4 shadow-xs lg:col-span-4 lg:sticky lg:top-20">
            <div className="space-y-3 border-b border-border/70 pb-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  {lockPageFilter && uniquePages.length === 1
                    ? `Page Sections (${scopedSections.length})`
                    : `Public Site Sections (${scopedSections.length})`}
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/40 px-2.5 py-0.5 text-[12px] font-semibold tabular-nums text-secondary-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                  {scopedSavedCount} custom
                </span>
              </div>

              <StudioSearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search pages, routes, or sections..."
                ariaLabel="Filter public site sections"
              />

              {showPageDropdown && (
                <div>
                  <select
                    aria-label="Filter by public page"
                    value={pageFilter}
                    onChange={(e) => setPageFilter(e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="all">All Pages ({uniquePages.length} pages)</option>
                    {uniquePages.map((pg) => (
                      <option key={pg.pageKey} value={pg.pageKey}>
                        {pg.pageLabel}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <StudioSegmentedFilter
                ariaLabel="Filter section customization status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { key: 'all', label: 'All' },
                  { key: 'custom', label: 'Custom' },
                  { key: 'default', label: 'Default' },
                ]}
              />
            </div>

            {isLoading ? (
              <StudioListSkeleton rows={6} label="Loading public site sections..." />
            ) : filteredSections.length === 0 ? (
              <StudioEmptyState
                icon={FileText}
                title="No matching sections"
                description="Try clearing your search query or adjusting the section filter."
              />
            ) : (
              <div className="mt-3 max-h-[540px] space-y-1.5 overflow-y-auto pr-1">
                {filteredSections.map((sec) => {
                  const key = `${sec.pageKey}:${sec.sectionKey}`;
                  const isSelected = key === selectedKey;
                  const savedOverride = savedBlocks.find(
                    (b) => b.pageKey === sec.pageKey && b.sectionKey === sec.sectionKey,
                  );
                  const isCustomized = Boolean(savedOverride);
                  const thumbUrl = savedOverride?.imageUrl || sec.imageUrl;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectSection(sec)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2.5 rounded-lg border px-2.5 py-2 text-left text-sm transition-all cursor-pointer',
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                          : 'border-transparent text-foreground hover:border-border hover:bg-muted/60',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <img
                          src={thumbUrl}
                          alt=""
                          aria-hidden="true"
                          className="h-9 w-12 shrink-0 rounded object-cover border border-black/10"
                        />
                        <div className="min-w-0">
                          <span className="block truncate font-medium">{sec.pageLabel}</span>
                          <span
                            className={cn(
                              'block truncate text-xs',
                              isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground',
                            )}
                          >
                            {sec.sectionLabel}
                          </span>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded px-2 py-0.5 text-[12px] font-semibold uppercase',
                          isCustomized
                            ? isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : isSelected
                              ? 'bg-white/10 text-white/80'
                              : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {isCustomized ? 'Custom' : 'Default'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Form, Live Preview & Photo Editor (8 cols) */}
          <div className="space-y-6 lg:col-span-8">
            <div className="rounded-lg border border-border bg-card p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2 py-0.5 text-[12px] font-semibold uppercase tracking-wider text-primary">
                    <span>{selectedDefault.pageKey}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedDefault.sectionKey}</span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    {selectedDefault.pageLabel} — {selectedDefault.sectionLabel}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {showPreview && (
                    <div
                      className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
                      role="group"
                      aria-label="Preview viewport width"
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewViewport('desktop')}
                        aria-pressed={previewViewport === 'desktop'}
                        title="Desktop preview"
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium transition-colors cursor-pointer',
                          previewViewport === 'desktop'
                            ? 'bg-background text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Desktop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewViewport('mobile')}
                        aria-pressed={previewViewport === 'mobile'}
                        title="Mobile preview"
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium transition-colors cursor-pointer',
                          previewViewport === 'mobile'
                            ? 'bg-background text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Mobile</span>
                      </button>
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowPreview((p) => !p)}
                  >
                    {showPreview ? (
                      <>
                        <EyeOff className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        Hide Preview
                      </>
                    ) : (
                      <>
                        <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        Live Preview
                      </>
                    )}
                  </Button>
                  {undoHistory[selectedKey] && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSaving}
                      onClick={handleUndoLastSave}
                    >
                      <History className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Undo Last Save
                    </Button>
                  )}
                  {matchedSaved && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setResetOpen(true)}
                    >
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Reset to Default
                    </Button>
                  )}
                </div>
              </div>

              {/* Live Public Site Hero/Section Preview */}
              {showPreview && (
                <div className="mt-5 rounded-lg border border-border/80 bg-muted/25 p-3">
                  <div
                    className={cn(
                      'mx-auto overflow-hidden rounded-lg border border-[#38485D] bg-[#142438] text-white shadow-md transition-all duration-300',
                      previewViewport === 'mobile' ? 'max-w-[360px]' : 'w-full',
                    )}
                  >
                    <div className="flex items-center justify-between border-b border-white/10 bg-[#0B1C30] px-3 py-1.5 text-[12px] text-[#F4F0E8]/70">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#B98256]" />
                        <span className="font-mono truncate">
                          amu-studentunion.vercel.app{selectedDefault.publicHref}
                        </span>
                      </div>
                      <span className="uppercase tracking-wider text-[#B98256]">
                        {previewViewport}
                      </span>
                    </div>
                    <div className="relative flex min-h-[215px] items-end p-6">
                      {form.meta?.videoUrl ? (
                        <video
                          key={form.meta.videoUrl}
                          src={form.meta.videoUrl}
                          poster={form.imageUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          aria-hidden="true"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : (
                        form.imageUrl && (
                          <img
                            src={form.imageUrl}
                            alt={form.imageAlt || form.headline}
                            className="absolute inset-0 h-full w-full object-cover object-top"
                          />
                        )
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
                      />
                      <div className="relative z-10 max-w-2xl space-y-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                        <span className="inline-block text-[12px] font-semibold uppercase tracking-[1.2px] text-[#B98256]">
                          LIVE PREVIEW · {form.eyebrow || selectedDefault.eyebrow}
                        </span>
                        <p className="text-xl leading-tight font-medium text-white sm:text-2xl">
                          {form.headline || 'Headline preview'}
                        </p>
                        {form.subheadline && (
                          <p className="line-clamp-2 text-xs leading-relaxed text-[#F4F0E8]/90">
                            {form.subheadline}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {form.ctaLabel && (
                            <span className="inline-flex items-center rounded-[2px] bg-[#B98256] px-3 py-1 text-[12px] font-medium text-foreground">
                              {form.ctaLabel}
                            </span>
                          )}
                          {form.secondaryCtaLabel && (
                            <span className="inline-flex items-center rounded-[2px] border border-[#F4F0E8]/60 px-3 py-1 text-[12px] font-medium text-white">
                              {form.secondaryCtaLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <form ref={formRef} onSubmit={handleSave} className="mt-6 space-y-5">
                <StudioPhotoField
                  idPrefix="block-photo"
                  label="Section / Banner Photo"
                  aspectHint={selectedDefault.aspectHint}
                  imageUrl={form.imageUrl}
                  imagePublicId={form.imagePublicId}
                  imageAlt={form.imageAlt}
                  onChange={(next) =>
                    setForm((prev) => ({
                      ...prev,
                      imageUrl: next.imageUrl,
                      imagePublicId: next.imagePublicId,
                      imageAlt: next.imageAlt ?? prev.imageAlt,
                    }))
                  }
                />

                <div className="space-y-4 rounded-lg border border-border bg-muted/10 p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Editorial Text &amp; Messaging
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="block-eyebrow">Eyebrow / Kicker Label</Label>
                      <Input
                        id="block-eyebrow"
                        value={form.eyebrow}
                        onChange={(e) => setForm((p) => ({ ...p, eyebrow: e.target.value }))}
                        className="mt-1.5 bg-background"
                      />
                    </div>
                    <div>
                      <Label htmlFor="block-headline">Main Headline</Label>
                      <Input
                        id="block-headline"
                        value={form.headline}
                        onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
                        className="mt-1.5 bg-background"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="block-subheadline">Subheadline</Label>
                    <Textarea
                      id="block-subheadline"
                      rows={2}
                      value={form.subheadline}
                      onChange={(e) => setForm((p) => ({ ...p, subheadline: e.target.value }))}
                      className="mt-1.5 bg-background"
                    />
                  </div>

                  <StudioRichTextarea
                    id="block-body"
                    label="Body Description"
                    rows={3}
                    value={form.body}
                    onChange={(body) => setForm((p) => ({ ...p, body }))}
                  />
                </div>

                <div className="space-y-4 rounded-lg border border-border bg-muted/10 p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Call-to-Action Links
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="block-cta-label">Primary Button Label</Label>
                      <Input
                        id="block-cta-label"
                        value={form.ctaLabel}
                        onChange={(e) => setForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                        className="mt-1.5 bg-background"
                      />
                    </div>
                    <div>
                      <Label htmlFor="block-cta-href">Primary Button Destination</Label>
                      <Input
                        id="block-cta-href"
                        value={form.ctaHref}
                        onChange={(e) => setForm((p) => ({ ...p, ctaHref: e.target.value }))}
                        className="mt-1.5 bg-background font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="block-cta2-label">Secondary Button Label (Optional)</Label>
                      <Input
                        id="block-cta2-label"
                        value={form.secondaryCtaLabel}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, secondaryCtaLabel: e.target.value }))
                        }
                        className="mt-1.5 bg-background"
                      />
                    </div>
                    <div>
                      <Label htmlFor="block-cta2-href">Secondary Button Link (Optional)</Label>
                      <Input
                        id="block-cta2-href"
                        value={form.secondaryCtaHref}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, secondaryCtaHref: e.target.value }))
                        }
                        className="mt-1.5 bg-background font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>

                <SectionMetaEditor
                  key={selectedKey}
                  defaultMeta={selectedDefault.meta}
                  posterImageUrl={form.imageUrl}
                  value={form.meta}
                  onChange={(meta) => setForm((p) => ({ ...p, meta }))}
                />

                <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/80 bg-card/95 px-4 py-3 shadow-md backdrop-blur-sm">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {isDirty && (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                        Unsaved changes
                      </span>
                    )}
                    <span>
                      {matchedSaved
                        ? 'Saving updates your live custom override (Ctrl+S).'
                        : 'Currently using built-in default copy until saved (Ctrl+S).'}
                    </span>
                  </div>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        Saving Section...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                        Save Section Changes
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
  );

  return (
    <>
      {embedded ? (
        editorGrid
      ) : (
        <>
          <PageTopbar title={pageTitle} subtitle={pageSubtitle} />
          <PageContainer>
            <StudioWorkspaceNav
              title={pageTitle}
              subtitle={pageSubtitle}
              publicHref={selectedDefault.publicHref}
              publicLabel={`Preview ${selectedDefault.pageLabel}`}
              autoRefresh={autoRefresh}
            />

            {activeCompanionLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {activeCompanionLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}

            {editorGrid}
          </PageContainer>
        </>
      )}

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset section to default?"
        description="This removes your custom text and photo override for this section and restores the original built-in Student Union copy."
        confirmLabel="Reset Section"
        isPending={isSaving}
        onConfirm={handleReset}
      />

      <ConfirmDialog
        open={Boolean(pendingSwitchDef)}
        onOpenChange={(open) => {
          if (!open) setPendingSwitchDef(null);
        }}
        title="Discard unsaved changes?"
        description="You have unsaved edits on this section. Switching sections now will discard them."
        confirmLabel="Discard & Switch"
        variant="default"
        onConfirm={() => {
          if (pendingSwitchDef) {
            applySelectSection(pendingSwitchDef);
            setPendingSwitchDef(null);
          }
        }}
      />
    </>
  );
}
