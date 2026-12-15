'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, Plus, Save, Star, Trash2 } from 'lucide-react';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/providers/toast-provider';
import { cmsJsonRequest } from '@/features/union-cms/client-api';
import { StudioPhotoField } from '@/features/union-cms/components/StudioPhotoField';
import { NEWS_CATEGORIES } from '@/features/landing/news-data';

interface NewsRecord {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  dateLabel: string;
  readTime: string;
  authorUnit: string;
  imageUrl: string;
  imagePublicId?: string | null;
  imageAlt: string;
  featured: boolean;
  published: boolean;
  takeaways: string[];
  bodyParagraphs: string[];
}

interface NewsFormState {
  id?: string;
  title: string;
  category: string;
  dateLabel: string;
  readTime: string;
  authorUnit: string;
  summary: string;
  takeawaysText: string;
  bodyText: string;
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  featured: boolean;
  published: boolean;
}

const EMPTY_FORM: NewsFormState = {
  title: '',
  category: NEWS_CATEGORIES[0],
  dateLabel: 'Dec 15, 2026',
  readTime: '3 min read',
  authorUnit: 'AMU Student Union Executive',
  summary: '',
  takeawaysText: '',
  bodyText: '',
  imageUrl: '/images/union/news-library.jpg',
  imagePublicId: null,
  imageAlt: 'Arba Minch University Student Union announcement',
  featured: false,
  published: true,
};

export default function UnionStudioNewsPage() {
  const toast = useToast();
  const [items, setItems] = useState<NewsRecord[]>([]);
  const [form, setForm] = useState<NewsFormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<NewsRecord | null>(null);

  const loadItems = useCallback(async () => {
    try {
      const res = await cmsJsonRequest<{ items: NewsRecord[] }>('/api/union-cms/news');
      setItems(res.items);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load dispatches');
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const startEdit = (item: NewsRecord) => {
    setForm({
      id: item.id,
      title: item.title,
      category: item.category,
      dateLabel: item.dateLabel,
      readTime: item.readTime,
      authorUnit: item.authorUnit,
      summary: item.summary,
      takeawaysText: item.takeaways.join('\n'),
      bodyText: item.bodyParagraphs.join('\n\n'),
      imageUrl: item.imageUrl,
      imagePublicId: item.imagePublicId ?? null,
      imageAlt: item.imageAlt,
      featured: item.featured,
      published: item.published,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const takeaways = form.takeawaysText
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);
      const bodyParagraphs = form.bodyText
        .split(/\n{2,}|\n/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 5);

      await cmsJsonRequest('/api/union-cms/news', {
        method: 'POST',
        body: JSON.stringify({
          ...(form.id ? { id: form.id } : {}),
          title: form.title,
          summary: form.summary,
          category: form.category,
          dateLabel: form.dateLabel,
          readTime: form.readTime,
          authorUnit: form.authorUnit,
          imageUrl: form.imageUrl,
          imagePublicId: form.imagePublicId,
          imageAlt: form.imageAlt || form.title,
          featured: form.featured,
          published: form.published,
          takeaways,
          bodyParagraphs,
        }),
      });

      toast.success(form.id ? 'Dispatch updated' : 'Dispatch published');
      setForm(EMPTY_FORM);
      await loadItems();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save dispatch');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    try {
      await cmsJsonRequest(`/api/union-cms/news?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      toast.success('Dispatch deleted');
      if (form.id === deleteTarget.id) setForm(EMPTY_FORM);
      setDeleteTarget(null);
      await loadItems();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete dispatch');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Topbar
        title="Newsroom Dispatch"
        subtitle="Write official notices, union updates, and student feature stories"
      />
      <PageContainer>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Published & Draft List (5 cols) */}
          <section className="rounded-xl border border-border bg-card p-5 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h1 className="text-base font-semibold text-foreground">
                Dispatches ({items.length})
              </h1>
              <Button type="button" size="sm" variant="outline" onClick={() => setForm(EMPTY_FORM)}>
                <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                New Dispatch
              </Button>
            </div>

            {isLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Loading newsroom...
              </div>
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No custom dispatches stored yet. Publish your first article using the composer.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-border">
                {items.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase">
                        <span className="text-primary">{item.category}</span>
                        {item.featured && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-700 dark:text-amber-300">
                            <Star className="h-2.5 w-2.5" aria-hidden="true" />
                            Featured
                          </span>
                        )}
                        <span
                          className={`rounded px-1.5 py-0.5 ${
                            item.published
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {item.published ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="text-xs text-muted-foreground">{item.dateLabel}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => startEdit(item)}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Composer (7 cols) */}
          <section className="rounded-xl border border-border bg-card p-6 lg:col-span-7">
            <h2 className="border-b border-border pb-3 text-lg font-bold text-foreground">
              {form.id ? 'Edit Dispatch' : 'Publish New Dispatch'}
            </h2>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <Label htmlFor="news-title">Headline</Label>
                <Input
                  id="news-title"
                  required
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Extended 24-Hour Library Access Approved..."
                  className="mt-1.5"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="news-category">Category</Label>
                  <select
                    id="news-category"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {NEWS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="news-date">Date Label</Label>
                  <Input
                    id="news-date"
                    required
                    value={form.dateLabel}
                    onChange={(e) => setForm((p) => ({ ...p, dateLabel: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="news-author">Author / Committee</Label>
                  <Input
                    id="news-author"
                    required
                    value={form.authorUnit}
                    onChange={(e) => setForm((p) => ({ ...p, authorUnit: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="news-summary">Lead Summary</Label>
                <Textarea
                  id="news-summary"
                  required
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                  className="mt-1.5"
                />
              </div>

              <StudioPhotoField
                idPrefix="news-photo"
                label="Article Cover Photo"
                aspectHint="16:9 Editorial Frame"
                imageUrl={form.imageUrl}
                imagePublicId={form.imagePublicId}
                imageAlt={form.imageAlt}
                onChange={(next) =>
                  setForm((p) => ({
                    ...p,
                    imageUrl: next.imageUrl,
                    imagePublicId: next.imagePublicId,
                    imageAlt: next.imageAlt ?? p.imageAlt,
                  }))
                }
              />

              <div>
                <Label htmlFor="news-takeaways">Key Takeaways (One bullet per line)</Label>
                <Textarea
                  id="news-takeaways"
                  rows={3}
                  value={form.takeawaysText}
                  onChange={(e) => setForm((p) => ({ ...p, takeawaysText: e.target.value }))}
                  placeholder="Reading halls remain open 24/7 through finals week"
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="news-body">Full Article Body (Separate paragraphs with blank line)</Label>
                <Textarea
                  id="news-body"
                  rows={5}
                  value={form.bodyText}
                  onChange={(e) => setForm((p) => ({ ...p, bodyText: e.target.value }))}
                  className="mt-1.5"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                  />
                  <span>Pin as Featured Dispatch</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                  />
                  <span>Published on Public Site</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                {form.id && (
                  <Button type="button" variant="ghost" onClick={() => setForm(EMPTY_FORM)}>
                    Cancel Edit
                  </Button>
                )}
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                      {form.id ? 'Update Dispatch' : 'Publish Dispatch'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </section>
        </div>
      </PageContainer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete dispatch?"
        description={`Remove "${deleteTarget?.title ?? ''}" from the Newsroom?`}
        confirmLabel="Delete"
        isPending={isSaving}
        onConfirm={confirmDelete}
      />
    </>
  );
}
