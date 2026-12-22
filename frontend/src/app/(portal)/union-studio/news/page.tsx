'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Megaphone,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
} from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/providers/toast-provider';
import { cmsJsonRequest } from '@/features/union-cms/client-api';
import { downloadCsv, getCsvDateStamp } from '@/lib/csv';
import { StudioPhotoField } from '@/features/union-cms/components/StudioPhotoField';
import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';
import {
  StudioEmptyState,
  StudioListBuilder,
  StudioListSkeleton,
  StudioRichTextarea,
  StudioSearchInput,
  StudioSegmentedFilter,
  StudioSwitch,
  StudioWorkspaceNav,
} from '@/features/union-cms/components/StudioUiPrimitives';
import {
  type StudioRefreshSource,
  useStudioAutoRefresh,
} from '@/features/union-cms/hooks/use-studio-auto-refresh';
import { NEWS_ARTICLES, NEWS_CATEGORIES } from '@/features/landing/news-data';
import { cn } from '@/lib/utils';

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
  isBuiltInSample?: boolean;
}

interface NewsletterSubscriberRecord {
  id: string;
  email: string;
  status: string;
  source: string;
  subscribedAt: string;
  unsubscribedAt?: string | null;
  createdAt: string;
}

interface NewsFormState {
  id?: string;
  slug?: string;
  isBuiltInSample?: boolean;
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
  id: undefined,
  slug: undefined,
  isBuiltInSample: false,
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
  const [tab, setTab] = useState<'dispatches' | 'page'>('dispatches');
  const [items, setItems] = useState<NewsRecord[]>([]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'dispatches' || requested === 'page') {
      setTab(requested);
    }
  }, []);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriberRecord[]>([]);
  const [subscriberSearch, setSubscriberSearch] = useState('');
  const [subscriberFilter, setSubscriberFilter] = useState<'all' | 'SUBSCRIBED' | 'UNSUBSCRIBED'>('all');
  const [updatingSubscriberId, setUpdatingSubscriberId] = useState<string | null>(null);
  const [form, setForm] = useState<NewsFormState>(EMPTY_FORM);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [showPreview, setShowPreview] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<NewsRecord | null>(null);

  const loadItems = useCallback(
    async (source: 'initial' | StudioRefreshSource = 'initial') => {
      try {
        const [newsRes, inboxRes] = await Promise.all([
          cmsJsonRequest<{ items: NewsRecord[] }>('/api/union-cms/news'),
          cmsJsonRequest<{ newsletterSubscribers?: NewsletterSubscriberRecord[] }>(
            '/api/union-cms/inbox',
          ).catch(() => ({ newsletterSubscribers: [] })),
        ]);
        setItems(Array.isArray(newsRes.items) ? newsRes.items : []);
        setSubscribers(
          Array.isArray(inboxRes.newsletterSubscribers) ? inboxRes.newsletterSubscribers : [],
        );
      } catch (err) {
        if (source !== 'auto') {
          toast.error(err instanceof Error ? err.message : 'Unable to load dispatches');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    void loadItems('initial');
  }, [loadItems]);

  const autoRefresh = useStudioAutoRefresh({
    onRefresh: (source) => loadItems(source),
    pauseWhen: isSaving,
    initialSynced: !isLoading,
  });

  const allDispatches = useMemo<NewsRecord[]>(() => {
    const savedSlugs = new Set(items.map((item) => item.slug));
    const builtInSamples: NewsRecord[] = NEWS_ARTICLES.filter(
      (article) => !savedSlugs.has(article.slug),
    ).map((article) => ({
      id: `sample:${article.slug}`,
      slug: article.slug,
      title: article.title,
      summary: article.summary,
      category: article.category,
      dateLabel: article.dateLabel,
      readTime: article.readTime,
      authorUnit: article.authorUnit,
      imageUrl: article.image,
      imagePublicId: null,
      imageAlt: article.imageAlt,
      featured: Boolean(article.featured),
      published: true,
      takeaways: [...article.takeaways],
      bodyParagraphs: [...article.body],
      isBuiltInSample: true,
    }));

    return [...items, ...builtInSamples];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allDispatches.filter((item) => {
      if (statusFilter === 'published' && !item.published) return false;
      if (statusFilter === 'draft' && (item.published || item.isBuiltInSample)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.authorUnit.toLowerCase().includes(q)
      );
    });
  }, [allDispatches, searchQuery, statusFilter]);

  const startEdit = (item: NewsRecord) => {
    setForm({
      id: item.isBuiltInSample ? undefined : item.id,
      slug: item.slug,
      isBuiltInSample: Boolean(item.isBuiltInSample),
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
          ...(form.slug ? { slug: form.slug } : {}),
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

      toast.success(
        form.id
          ? 'Dispatch updated'
          : form.isBuiltInSample
            ? 'Sample dispatch customized and published'
            : 'Dispatch published',
      );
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

  const activeSubscriberCount = useMemo(
    () => subscribers.filter((sub) => sub.status === 'SUBSCRIBED').length,
    [subscribers],
  );

  const filteredSubscribers = useMemo(() => {
    const q = subscriberSearch.trim().toLowerCase();
    return subscribers.filter((sub) => {
      if (subscriberFilter !== 'all' && sub.status !== subscriberFilter) return false;
      if (!q) return true;
      return (
        sub.email.toLowerCase().includes(q) ||
        sub.source.toLowerCase().includes(q)
      );
    });
  }, [subscribers, subscriberSearch, subscriberFilter]);

  const toggleSubscriberStatus = async (sub: NewsletterSubscriberRecord) => {
    const nextStatus = sub.status === 'SUBSCRIBED' ? 'UNSUBSCRIBED' : 'SUBSCRIBED';
    setUpdatingSubscriberId(sub.id);
    try {
      await cmsJsonRequest('/api/union-cms/inbox', {
        method: 'PATCH',
        body: JSON.stringify({
          inboxType: 'newsletter-subscriber',
          id: sub.id,
          status: nextStatus,
        }),
      });
      toast.success(
        nextStatus === 'SUBSCRIBED'
          ? `Reactivated ${sub.email}`
          : `Unsubscribed ${sub.email}`,
      );
      await loadItems();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update subscriber');
    } finally {
      setUpdatingSubscriberId(null);
    }
  };

  const handleExportSubscribersCsv = () => {
    if (filteredSubscribers.length === 0) return;
    downloadCsv(
      `union-briefing-subscribers-${getCsvDateStamp()}.csv`,
      ['Email', 'Status', 'Source', 'Subscribed At', 'Unsubscribed At'],
      filteredSubscribers.map((sub) => [
        sub.email,
        sub.status,
        sub.source,
        sub.subscribedAt ? sub.subscribedAt.slice(0, 10) : '',
        sub.unsubscribedAt ? sub.unsubscribedAt.slice(0, 10) : '',
      ]),
    );
  };

  return (
    <>
      <PageTopbar
        title="Newsroom Dispatch"
        subtitle="Write official notices, union updates, and student feature stories"
      />
      <PageContainer>
        <StudioWorkspaceNav
          publicHref="/news"
          publicLabel="View Newsroom"
          autoRefresh={autoRefresh}
        />

        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          <Button
            type="button"
            variant={tab === 'dispatches' ? 'default' : 'outline'}
            onClick={() => setTab('dispatches')}
          >
            Dispatches &amp; Subscribers ({allDispatches.length})
          </Button>
          <Button
            type="button"
            variant={tab === 'page' ? 'default' : 'outline'}
            onClick={() => setTab('page')}
          >
            Page Content
          </Button>
        </div>

        {tab === 'page' ? (
          <UnionStudioPagesEditor initialPageKey="news" lockPageFilter embedded />
        ) : (
        <>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Published & Draft List (5 cols) */}
          <section className="rounded-lg border border-border bg-card p-4 shadow-xs lg:col-span-5 lg:sticky lg:top-20">
            <div className="space-y-3 border-b border-border pb-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Dispatches ({allDispatches.length})
                </h2>
                <Button type="button" size="sm" variant="outline" onClick={() => setForm(EMPTY_FORM)}>
                  <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                  New Dispatch
                </Button>
              </div>

              <StudioSearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search dispatches by headline..."
                ariaLabel="Filter dispatches"
              />

              <StudioSegmentedFilter
                ariaLabel="Filter dispatches by publish status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { key: 'all', label: 'All' },
                  { key: 'published', label: 'Published' },
                  { key: 'draft', label: 'Draft' },
                ]}
              />
            </div>

            {isLoading ? (
              <StudioListSkeleton rows={4} label="Loading newsroom..." />
            ) : filteredItems.length === 0 ? (
              <StudioEmptyState
                icon={Megaphone}
                title={allDispatches.length === 0 ? 'No dispatches yet' : 'No matching dispatches'}
                description={
                  allDispatches.length === 0
                    ? 'Publish your first official announcement or feature story using the composer.'
                    : 'Adjust your search query or publish status filter.'
                }
              />
            ) : (
              <div className="mt-3 max-h-[540px] divide-y divide-border overflow-y-auto pr-1">
                {filteredItems.map((item) => {
                  const isEditing = item.isBuiltInSample
                    ? !form.id && Boolean(form.isBuiltInSample) && form.slug === item.slug
                    : form.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'flex items-start justify-between gap-3 rounded-lg px-2 py-3 transition-colors',
                        isEditing && 'bg-primary/5 ring-1 ring-primary/25'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                      >
                        <img
                          src={item.imageUrl}
                          alt=""
                          aria-hidden="true"
                          className="h-11 w-14 shrink-0 rounded border border-border object-cover"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold uppercase">
                            <span className="text-primary">{item.category}</span>
                            {item.featured && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-700 dark:text-amber-300">
                                <Star className="h-2.5 w-2.5" aria-hidden="true" />
                                Featured
                              </span>
                            )}
                            <span
                              className={`rounded px-1.5 py-0.5 ${
                                item.isBuiltInSample
                                  ? 'bg-primary/10 text-primary'
                                  : item.published
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {item.isBuiltInSample
                                ? 'Sample'
                                : item.published
                                  ? 'Published'
                                  : 'Draft'}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-foreground">
                            {item.title}
                          </p>
                          <p className="text-xs text-muted-foreground">{item.dateLabel}</p>
                        </div>
                      </button>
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
                        {!item.isBuiltInSample && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Delete ${item.title}`}
                            onClick={() => setDeleteTarget(item)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Composer (7 cols) */}
          <section className="rounded-lg border border-border bg-card p-6 shadow-xs lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  {form.id
                    ? 'Edit Dispatch'
                    : form.isBuiltInSample
                      ? 'Customize Sample Dispatch'
                      : 'Publish New Dispatch'}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Compose official announcements with cover photography and structured takeaways.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowPreview((p) => !p)}
              >
                {showPreview ? (
                  <>
                    <EyeOff className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Hide Card Preview
                  </>
                ) : (
                  <>
                    <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Preview Card
                  </>
                )}
              </Button>
            </div>

            {form.isBuiltInSample && (
              <div className="mt-4 rounded-md border border-primary/25 bg-primary/5 px-3.5 py-2.5 text-xs text-foreground">
                Editing a built-in sample currently shown on <span className="font-mono">/news</span>. Saving publishes your customized copy and replaces the default sample.
              </div>
            )}

            {showPreview && (
              <div className="mt-4 overflow-hidden rounded-lg border border-[#E6E2DA] bg-white text-foreground shadow-xs">
                <div className="grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <img
                      src={form.imageUrl || '/images/union/news-library.jpg'}
                      alt={form.imageAlt || form.title || 'Preview'}
                      className="h-40 w-full object-cover sm:h-full"
                    />
                  </div>
                  <div className="space-y-1.5 p-4 sm:col-span-7">
                    <span className="text-[12px] font-semibold uppercase tracking-wider text-[#83542C]">
                      {form.category} · {form.dateLabel}
                    </span>
                    <h3 className="text-lg leading-snug font-medium text-foreground">
                      {form.title || 'Dispatch headline preview'}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#667085]">
                      {form.summary || 'Lead summary will appear here on the public Newsroom page.'}
                    </p>
                    <p className="pt-1 text-[12px] text-[#223146]">By {form.authorUnit}</p>
                  </div>
                </div>
              </div>
            )}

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
                  placeholder="Concise 1–2 sentence overview displayed on the Newsroom card..."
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

              <StudioListBuilder
                id="news-takeaways"
                label="Key Takeaways"
                value={form.takeawaysText}
                onChange={(takeawaysText) => setForm((p) => ({ ...p, takeawaysText }))}
                placeholder="e.g., Reading halls remain open 24/7 through finals week"
                emptyHint="Optional: add key highlight bullets shown at the top of the article."
              />

              <StudioRichTextarea
                id="news-body"
                label="Full Article Body"
                rows={5}
                value={form.bodyText}
                onChange={(bodyText) => setForm((p) => ({ ...p, bodyText }))}
                placeholder="Write the full announcement or story..."
                showReadingTime
              />

              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                <StudioSwitch
                  id="news-featured"
                  checked={form.featured}
                  onChange={(featured) => setForm((p) => ({ ...p, featured }))}
                  label="Pin as Featured Dispatch"
                  description="Highlights this post at the top of /news"
                />
                <StudioSwitch
                  id="news-published"
                  checked={form.published}
                  onChange={(published) => setForm((p) => ({ ...p, published }))}
                  label="Published on Public Site"
                  description="Visible to students and visitors"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                {(form.id || form.isBuiltInSample) && (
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
                      {form.id
                        ? 'Update Dispatch'
                        : form.isBuiltInSample
                          ? 'Save & Publish Sample'
                          : 'Publish Dispatch'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </section>
        </div>

        {/* Weekly Briefing Subscribers */}
        <section className="mt-6 rounded-lg border border-border bg-card p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                Weekly Briefing Subscribers ({activeSubscriberCount} active)
              </h2>
              <p className="text-xs text-muted-foreground">
                Students and visitors subscribed on <span className="font-mono">/news</span> to receive weekly AMU Student Union Dispatch summaries.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={filteredSubscribers.length === 0}
              onClick={handleExportSubscribersCsv}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </Button>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <StudioSearchInput
                value={subscriberSearch}
                onChange={setSubscriberSearch}
                placeholder="Search subscribers by email..."
                ariaLabel="Search briefing subscribers"
              />
            </div>
            <StudioSegmentedFilter
              ariaLabel="Filter briefing subscribers by status"
              value={subscriberFilter}
              onChange={setSubscriberFilter}
              options={[
                { key: 'all', label: `All (${subscribers.length})` },
                { key: 'SUBSCRIBED', label: `Active (${activeSubscriberCount})` },
                {
                  key: 'UNSUBSCRIBED',
                  label: `Unsubscribed (${subscribers.length - activeSubscriberCount})`,
                },
              ]}
            />
          </div>

          {isLoading ? (
            <StudioListSkeleton rows={3} label="Loading subscribers..." />
          ) : filteredSubscribers.length === 0 ? (
            <StudioEmptyState
              icon={Mail}
              title={
                subscribers.length === 0
                  ? 'No briefing subscribers yet'
                  : 'No matching subscribers'
              }
              description={
                subscribers.length === 0
                  ? 'Subscriptions submitted on the public /news page will appear here.'
                  : 'Adjust your search query or status filter.'
              }
            />
          ) : (
            <div className="mt-4 divide-y divide-border rounded-md border border-border">
              {filteredSubscribers.map((sub) => {
                const isActive = sub.status === 'SUBSCRIBED';
                const isBusy = updatingSubscriberId === sub.id;
                return (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">{sub.email}</span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[12px] font-semibold uppercase',
                            isActive
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {isActive ? 'Subscribed' : 'Unsubscribed'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Source: {sub.source} · Subscribed{' '}
                        {new Date(sub.subscribedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => void toggleSubscriberStatus(sub)}
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : isActive ? (
                        'Unsubscribe'
                      ) : (
                        'Reactivate'
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        </>
        )}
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
