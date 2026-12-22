'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, Loader2, Pencil, Plus, Save, Star, Trash2 } from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/providers/toast-provider';
import { cmsJsonRequest } from '@/features/union-cms/client-api';
import { StudioPhotoField } from '@/features/union-cms/components/StudioPhotoField';
import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';
import {
  StudioEmptyState,
  StudioListSkeleton,
  StudioRichTextarea,
  StudioSearchInput,
  StudioSwitch,
  StudioWorkspaceNav,
} from '@/features/union-cms/components/StudioUiPrimitives';
import {
  type StudioRefreshSource,
  useStudioAutoRefresh,
} from '@/features/union-cms/hooks/use-studio-auto-refresh';
import { ACTIVITY_CATEGORIES } from '@/features/landing/activities-data';
import { cn } from '@/lib/utils';

interface ActivityRecord {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  overviewParagraph: string;
  category: string;
  statusLabel: string;
  timeframe: 'upcoming' | 'past';
  dateLabel: string;
  timeLabel: string;
  venue: string;
  campusLocation: string;
  organizer: string;
  contactEmail: string;
  participationModel: string;
  objectives: string;
  requirements: string;
  speakers: string;
  imageUrl: string;
  imagePublicId?: string | null;
  imageAlt: string;
  featured: boolean;
  published: boolean;
  _count?: { registrations: number };
}

interface RegistrationRecord {
  id: string;
  activitySlug?: string;
  activityTitle?: string;
  studentName: string;
  studentIdCode: string;
  campus: string;
  status: string;
  createdAt: string;
  activity?: { title: string; dateLabel: string } | null;
}

interface ActivityFormState {
  id?: string;
  title: string;
  shortTitle: string;
  category: string;
  statusLabel: string;
  timeframe: 'upcoming' | 'past';
  dateLabel: string;
  timeLabel: string;
  venue: string;
  summary: string;
  overviewParagraph: string;
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  featured: boolean;
  published: boolean;
}

const EMPTY_FORM: ActivityFormState = {
  title: '',
  shortTitle: '',
  category: ACTIVITY_CATEGORIES[0],
  statusLabel: 'Registration Open',
  timeframe: 'upcoming',
  dateLabel: 'Jan 20, 2027',
  timeLabel: '4:00 PM – 7:30 PM',
  venue: 'Main Campus Amphitheater',
  summary: '',
  overviewParagraph: '',
  imageUrl: '/images/union/activities-featured-festival.jpg',
  imagePublicId: null,
  imageAlt: 'Student Union campus event',
  featured: false,
  published: true,
};

export default function UnionStudioActivitiesPage() {
  const toast = useToast();
  const [tab, setTab] = useState<'events' | 'rsvps' | 'page'>('events');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'events' || requested === 'rsvps' || requested === 'page') {
      setTab(requested);
    }
  }, []);
  const [items, setItems] = useState<ActivityRecord[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState<ActivityFormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ActivityRecord | null>(null);

  const loadAll = useCallback(
    async (source: 'initial' | StudioRefreshSource = 'initial') => {
      try {
        const [actRes, inboxRes] = await Promise.all([
          cmsJsonRequest<{ items: ActivityRecord[] }>('/api/union-cms/activities'),
          cmsJsonRequest<{ activityRegistrations: RegistrationRecord[] }>('/api/union-cms/inbox'),
        ]);
        setItems(actRes.items);
        setRegistrations(inboxRes.activityRegistrations);
      } catch (err) {
        if (source !== 'auto') {
          toast.error(err instanceof Error ? err.message : 'Unable to load activities');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    void loadAll('initial');
  }, [loadAll]);

  const autoRefresh = useStudioAutoRefresh({
    onRefresh: (source) => loadAll(source),
    pauseWhen: isSaving,
    initialSynced: !isLoading,
  });

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const startEdit = (item: ActivityRecord) => {
    setTab('events');
    setForm({
      id: item.id,
      title: item.title,
      shortTitle: item.shortTitle,
      category: item.category,
      statusLabel: item.statusLabel,
      timeframe: item.timeframe,
      dateLabel: item.dateLabel,
      timeLabel: item.timeLabel,
      venue: item.venue,
      summary: item.summary,
      overviewParagraph: item.overviewParagraph,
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
      await cmsJsonRequest('/api/union-cms/activities', {
        method: 'POST',
        body: JSON.stringify({
          ...(form.id ? { id: form.id } : {}),
          title: form.title,
          shortTitle: form.shortTitle || form.title.slice(0, 32),
          summary: form.summary,
          overviewParagraph: form.overviewParagraph || form.summary,
          category: form.category,
          statusLabel: form.statusLabel,
          timeframe: form.timeframe,
          dateRangeBucket: 'this-month',
          dateLabel: form.dateLabel,
          timeLabel: form.timeLabel,
          venue: form.venue,
          campusLocation: `${form.venue}, Arba Minch University`,
          organizer: 'AMU Student Union Activities Office',
          contactEmail: 'union@amu.edu.et',
          participationModel: 'Free student registration with AMU ID.',
          objectives: 'Encourage student participation and cross-faculty collaboration.',
          requirements: 'Open to all enrolled AMU students.',
          speakers: 'Student Union Coordinators & Guest Speakers',
          imageUrl: form.imageUrl,
          imagePublicId: form.imagePublicId,
          imageAlt: form.imageAlt || form.title,
          featured: form.featured,
          published: form.published,
        }),
      });
      toast.success(form.id ? 'Activity updated' : 'Activity created');
      setForm(EMPTY_FORM);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save activity');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    try {
      await cmsJsonRequest(`/api/union-cms/activities?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      toast.success('Activity deleted');
      if (form.id === deleteTarget.id) setForm(EMPTY_FORM);
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete activity');
    } finally {
      setIsSaving(false);
    }
  };

  const updateRsvpStatus = async (id: string, status: 'REGISTERED' | 'CANCELLED') => {
    try {
      await cmsJsonRequest('/api/union-cms/inbox', {
        method: 'PATCH',
        body: JSON.stringify({ inboxType: 'activity-registration', id, status }),
      });
      toast.success(`RSVP marked ${status}`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update RSVP');
    }
  };

  return (
    <>
      <PageTopbar
        title="Activities & Gallery"
        subtitle="Manage upcoming campus events, registration status, past archives, and student RSVPs"
      />
      <PageContainer>
        <StudioWorkspaceNav
          publicHref="/activities"
          publicLabel="View Activities"
          autoRefresh={autoRefresh}
        />

        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          <Button
            type="button"
            variant={tab === 'events' ? 'default' : 'outline'}
            onClick={() => setTab('events')}
          >
            Events &amp; Archive ({items.length})
          </Button>
          <Button
            type="button"
            variant={tab === 'rsvps' ? 'default' : 'outline'}
            onClick={() => setTab('rsvps')}
          >
            Student RSVPs ({registrations.length})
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
          <UnionStudioPagesEditor
            initialPageKey="activities"
            relatedPageKeys={['activities', 'activities-past']}
            lockPageFilter
            embedded
          />
        ) : tab === 'events' ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-border bg-card p-4 shadow-xs lg:col-span-5 lg:sticky lg:top-20">
              <div className="space-y-3 border-b border-border pb-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">Scheduled Activities</h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setForm(EMPTY_FORM)}
                  >
                    <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                    New Event
                  </Button>
                </div>

                <StudioSearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search events by title or venue..."
                  ariaLabel="Filter scheduled activities"
                />
              </div>

              {isLoading ? (
                <StudioListSkeleton rows={4} label="Loading activities..." />
              ) : filteredItems.length === 0 ? (
                <StudioEmptyState
                  icon={CalendarClock}
                  title={items.length === 0 ? 'No activities yet' : 'No matching events'}
                  description={
                    items.length === 0
                      ? 'Schedule upcoming student events or archive past highlights.'
                      : 'Adjust your search query to locate an event.'
                  }
                />
              ) : (
                <div className="mt-3 max-h-[540px] divide-y divide-border overflow-y-auto pr-1">
                  {filteredItems.map((item) => {
                    const isEditing = form.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          'flex items-start justify-between gap-2 rounded-lg px-2 py-3 transition-colors',
                          isEditing && 'bg-primary/5 ring-1 ring-primary/25'
                        )}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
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
                                  Hero
                                </span>
                              )}
                              <span className="text-muted-foreground">· {item.statusLabel}</span>
                            </div>
                            <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                              {item.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.dateLabel} · {item.venue} · {item._count?.registrations ?? 0} RSVPs
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1">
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
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-lg border border-border bg-card p-6 shadow-xs lg:col-span-7">
              <h2 className="border-b border-border pb-3 text-xl font-semibold tracking-tight text-foreground">
                {form.id ? 'Edit Activity' : 'Create Activity'}
              </h2>
              <form onSubmit={handleSave} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="act-title">Event Title</Label>
                    <Input
                      id="act-title"
                      required
                      value={form.title}
                      onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="act-short">Short Label (Mobile Bar)</Label>
                    <Input
                      id="act-short"
                      required
                      value={form.shortTitle}
                      onChange={(e) => setForm((p) => ({ ...p, shortTitle: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="act-cat">Category</Label>
                    <select
                      id="act-cat"
                      value={form.category}
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                      className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {ACTIVITY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="act-status">Status</Label>
                    <select
                      id="act-status"
                      value={form.statusLabel}
                      onChange={(e) => setForm((p) => ({ ...p, statusLabel: e.target.value }))}
                      className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Registration Open">Registration Open</option>
                      <option value="Fully Booked">Fully Booked</option>
                      <option value="Coming Soon">Coming Soon</option>
                      <option value="Registration Closed">Registration Closed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="act-timeframe">Timeframe</Label>
                    <select
                      id="act-timeframe"
                      value={form.timeframe}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, timeframe: e.target.value as 'upcoming' | 'past' }))
                      }
                      className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="past">Past Highlight</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="act-date">Date Label</Label>
                    <Input
                      id="act-date"
                      required
                      value={form.dateLabel}
                      onChange={(e) => setForm((p) => ({ ...p, dateLabel: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="act-time">Time Window</Label>
                    <Input
                      id="act-time"
                      required
                      value={form.timeLabel}
                      onChange={(e) => setForm((p) => ({ ...p, timeLabel: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="act-venue">Campus Venue</Label>
                    <Input
                      id="act-venue"
                      required
                      value={form.venue}
                      onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <StudioPhotoField
                  idPrefix="act-photo"
                  label="Event Banner Photo"
                  aspectHint="16:9 Event Card"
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
                  <Label htmlFor="act-summary">Short Summary</Label>
                  <Textarea
                    id="act-summary"
                    required
                    rows={2}
                    value={form.summary}
                    onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>

                <StudioRichTextarea
                  id="act-overview"
                  label="Detailed Overview"
                  required
                  rows={3}
                  value={form.overviewParagraph}
                  onChange={(overviewParagraph) =>
                    setForm((p) => ({ ...p, overviewParagraph }))
                  }
                  placeholder="Share schedule details, speakers, and what attendees should expect..."
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <StudioSwitch
                    id="act-featured"
                    checked={form.featured}
                    onChange={(featured) => setForm((p) => ({ ...p, featured }))}
                    label="Feature on /activities Hero"
                    description="Spotlights this event at the top of Activities"
                  />
                  <StudioSwitch
                    id="act-published"
                    checked={form.published}
                    onChange={(published) => setForm((p) => ({ ...p, published }))}
                    label="Visible on Public Site"
                    description="Published on /activities and calendar"
                  />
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
                        {form.id ? 'Update Activity' : 'Save Activity'}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        ) : (
          <section className="rounded-lg border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-bold text-foreground">Student Event RSVPs</h2>
            {registrations.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No student event registrations recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {registrations.map((reg) => (
                  <div
                    key={reg.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {reg.studentName} ({reg.studentIdCode})
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {reg.campus} · {reg.activity?.title ?? reg.activityTitle ?? reg.activitySlug ?? 'Campus Activity'}
                        {reg.activity?.dateLabel ? ` (${reg.activity.dateLabel})` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">
                        {reg.status}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateRsvpStatus(
                            reg.id,
                            reg.status === 'REGISTERED' ? 'CANCELLED' : 'REGISTERED'
                          )
                        }
                      >
                        Toggle Status
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </PageContainer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete activity?"
        description={`Remove "${deleteTarget?.title ?? ''}" from the calendar?`}
        confirmLabel="Delete"
        isPending={isSaving}
        onConfirm={confirmDelete}
      />
    </>
  );
}
