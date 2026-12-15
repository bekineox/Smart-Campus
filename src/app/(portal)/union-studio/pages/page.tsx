'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Loader2, RotateCcw, Save } from 'lucide-react';
import Topbar from '@/components/layout/topbar';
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
  UNION_PAGE_SECTIONS,
} from '@/features/union-cms/catalog-defaults';
import { StudioPhotoField } from '@/features/union-cms/components/StudioPhotoField';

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
}

function toFormState(
  def: PageSectionDefault,
  saved?: CmsPageBlockRecord | null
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
  };
}

export default function UnionStudioPagesEditor() {
  const toast = useToast();
  const [savedBlocks, setSavedBlocks] = useState<CmsPageBlockRecord[]>([]);
  const [selectedKey, setSelectedKey] = useState(
    `${UNION_PAGE_SECTIONS[0].pageKey}:${UNION_PAGE_SECTIONS[0].sectionKey}`
  );
  const [form, setForm] = useState<BlockFormState>(() =>
    toFormState(UNION_PAGE_SECTIONS[0], null)
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const selectedDefault =
    UNION_PAGE_SECTIONS.find((s) => `${s.pageKey}:${s.sectionKey}` === selectedKey) ??
    UNION_PAGE_SECTIONS[0];

  const matchedSaved =
    savedBlocks.find(
      (b) =>
        b.pageKey === selectedDefault.pageKey &&
        b.sectionKey === selectedDefault.sectionKey
    ) ?? null;

  useEffect(() => {
    let active = true;
    cmsJsonRequest<{ blocks: CmsPageBlockRecord[] }>('/api/union-cms/blocks')
      .then((data) => {
        if (!active) return;
        setSavedBlocks(data.blocks);
        const firstMatch =
          data.blocks.find(
            (b) =>
              b.pageKey === UNION_PAGE_SECTIONS[0].pageKey &&
              b.sectionKey === UNION_PAGE_SECTIONS[0].sectionKey
          ) ?? null;
        setForm(toFormState(UNION_PAGE_SECTIONS[0], firstMatch));
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : 'Unable to load saved page blocks');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleSelectSection = (def: PageSectionDefault) => {
    setSelectedKey(`${def.pageKey}:${def.sectionKey}`);
    const match =
      savedBlocks.find(
        (b) => b.pageKey === def.pageKey && b.sectionKey === def.sectionKey
      ) ?? null;
    setForm(toFormState(def, match));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        pageKey: selectedDefault.pageKey,
        sectionKey: selectedDefault.sectionKey,
        eyebrow: form.eyebrow || null,
        headline: form.headline || null,
        subheadline: form.subheadline || null,
        body: form.body || null,
        ctaLabel: form.ctaLabel || null,
        ctaHref: form.ctaHref || null,
        secondaryCtaLabel: form.secondaryCtaLabel || null,
        secondaryCtaHref: form.secondaryCtaHref || null,
        imageUrl: form.imageUrl || null,
        imagePublicId: form.imagePublicId ?? null,
        imageAlt: form.imageAlt || null,
      };
      const res = await cmsJsonRequest<{ block: CmsPageBlockRecord }>(
        '/api/union-cms/blocks',
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      setSavedBlocks((prev) => {
        const filtered = prev.filter((b) => b.id !== res.block.id);
        return [...filtered, res.block];
      });
      toast.success(`Saved ${selectedDefault.pageLabel} — ${selectedDefault.sectionLabel}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save page changes');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    setIsSaving(true);
    try {
      await cmsJsonRequest(
        `/api/union-cms/blocks?pageKey=${encodeURIComponent(selectedDefault.pageKey)}&sectionKey=${encodeURIComponent(selectedDefault.sectionKey)}`,
        { method: 'DELETE' }
      );
      setSavedBlocks((prev) =>
        prev.filter(
          (b) =>
            !(
              b.pageKey === selectedDefault.pageKey &&
              b.sectionKey === selectedDefault.sectionKey
            )
        )
      );
      setForm(toFormState(selectedDefault, null));
      setResetOpen(false);
      toast.success('Section reset to built-in editorial defaults');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reset section');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Topbar
        title="Pages & Photos"
        subtitle="Edit hero photography, headlines, and calls to action across all public Student Union pages"
      />
      <PageContainer>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Section Picker (4 cols) */}
          <aside className="rounded-xl border border-border bg-card p-4 lg:col-span-4">
            <h2 className="px-2 pb-3 text-sm font-semibold text-foreground">
              Public Site Sections ({UNION_PAGE_SECTIONS.length})
            </h2>
            {isLoading ? (
              <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Loading sections...
              </div>
            ) : (
              <div className="space-y-1.5">
                {UNION_PAGE_SECTIONS.map((sec) => {
                  const key = `${sec.pageKey}:${sec.sectionKey}`;
                  const isSelected = key === selectedKey;
                  const isCustomized = savedBlocks.some(
                    (b) => b.pageKey === sec.pageKey && b.sectionKey === sec.sectionKey
                  );
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectSection(sec)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'text-foreground hover:bg-muted'
                      }`}
                    >
                      <div>
                        <span className="block font-medium">{sec.pageLabel}</span>
                        <span
                          className={`block text-xs ${
                            isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'
                          }`}
                        >
                          {sec.sectionLabel}
                        </span>
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          isCustomized
                            ? isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : isSelected
                              ? 'bg-white/10 text-white/80'
                              : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {isCustomized ? 'Custom' : 'Default'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right Form & Photo Editor (8 cols) */}
          <div className="rounded-xl border border-border bg-card p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {selectedDefault.pageKey} · {selectedDefault.sectionKey}
                </span>
                <h1 className="text-xl font-bold text-foreground">
                  {selectedDefault.pageLabel} — {selectedDefault.sectionLabel}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={selectedDefault.publicHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <span>Open Live Page</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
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

            <form onSubmit={handleSave} className="mt-6 space-y-5">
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="block-eyebrow">Eyebrow / Kicker Label</Label>
                  <Input
                    id="block-eyebrow"
                    value={form.eyebrow}
                    onChange={(e) => setForm((p) => ({ ...p, eyebrow: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="block-headline">Main Headline</Label>
                  <Input
                    id="block-headline"
                    value={form.headline}
                    onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
                    className="mt-1.5"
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
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="block-body">Body Description</Label>
                <Textarea
                  id="block-body"
                  rows={3}
                  value={form.body}
                  onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
                  className="mt-1.5"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="block-cta-label">Primary Button Label</Label>
                  <Input
                    id="block-cta-label"
                    value={form.ctaLabel}
                    onChange={(e) => setForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="block-cta-href">Primary Button Destination</Label>
                  <Input
                    id="block-cta-href"
                    value={form.ctaHref}
                    onChange={(e) => setForm((p) => ({ ...p, ctaHref: e.target.value }))}
                    className="mt-1.5"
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
                    className="mt-1.5"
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
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div className="flex justify-end border-t border-border pt-4">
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
      </PageContainer>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset section to default?"
        description="This removes your custom text and photo override for this section and restores the original built-in Student Union copy."
        confirmLabel="Reset Section"
        isPending={isSaving}
        onConfirm={handleReset}
      />
    </>
  );
}
