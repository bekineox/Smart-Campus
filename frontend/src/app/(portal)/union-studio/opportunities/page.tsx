'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/providers/toast-provider';
import { cmsJsonRequest } from '@/features/union-cms/client-api';
import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';
import {
  StudioEmptyState,
  StudioListBuilder,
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
import { OPPORTUNITY_CATEGORIES } from '@/features/landing/services-data';
import { cn } from '@/lib/utils';

interface OpportunityRecord {
  id: string;
  title: string;
  category: string;
  eligibility: string;
  sponsor: string;
  fundingOrStipend: string;
  deadlineLabel: string;
  statusLabel: string;
  summary: string;
  checklist: string[];
  endorsementNote: string;
  published: boolean;
  _count?: { endorsementRequests: number };
}

interface EndorsementRecord {
  id: string;
  opportunitySlug?: string;
  opportunityTitle?: string;
  studentName: string;
  studentIdCode: string;
  campus?: string | null;
  status: string;
  createdAt: string;
  opportunity?: { title: string } | null;
}

interface OpportunityFormState {
  id?: string;
  title: string;
  category: string;
  eligibility: string;
  sponsor: string;
  fundingOrStipend: string;
  deadlineLabel: string;
  statusLabel: string;
  summary: string;
  checklistText: string;
  endorsementNote: string;
  published: boolean;
}

const EMPTY_FORM: OpportunityFormState = {
  title: '',
  category: OPPORTUNITY_CATEGORIES[0],
  eligibility: 'Undergraduate',
  sponsor: 'AMU Academic & Career Partners',
  fundingOrStipend: 'Full tuition + stipend',
  deadlineLabel: 'Feb 15, 2027',
  statusLabel: 'Open for Applications',
  summary: '',
  checklistText: '',
  endorsementNote: 'Request verification at Student Union Room 104.',
  published: true,
};

export default function UnionStudioOpportunitiesPage() {
  const toast = useToast();
  const [tab, setTab] = useState<'listings' | 'endorsements' | 'page'>('listings');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'listings' || requested === 'endorsements' || requested === 'page') {
      setTab(requested);
    }
  }, []);
  const [items, setItems] = useState<OpportunityRecord[]>([]);
  const [endorsements, setEndorsements] = useState<EndorsementRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState<OpportunityFormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<OpportunityRecord | null>(null);

  const loadAll = useCallback(
    async (source: 'initial' | StudioRefreshSource = 'initial') => {
      try {
        const [oppRes, inboxRes] = await Promise.all([
          cmsJsonRequest<{ items: OpportunityRecord[] }>('/api/union-cms/opportunities'),
          cmsJsonRequest<{ endorsementRequests: EndorsementRecord[] }>('/api/union-cms/inbox'),
        ]);
        setItems(oppRes.items);
        setEndorsements(inboxRes.endorsementRequests);
      } catch (err) {
        if (source !== 'auto') {
          toast.error(err instanceof Error ? err.message : 'Unable to load opportunities');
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
        item.sponsor.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const startEdit = (item: OpportunityRecord) => {
    setTab('listings');
    setForm({
      id: item.id,
      title: item.title,
      category: item.category,
      eligibility: item.eligibility,
      sponsor: item.sponsor,
      fundingOrStipend: item.fundingOrStipend,
      deadlineLabel: item.deadlineLabel,
      statusLabel: item.statusLabel,
      summary: item.summary,
      checklistText: item.checklist.join('\n'),
      endorsementNote: item.endorsementNote,
      published: item.published,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const checklist = form.checklistText
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);
      await cmsJsonRequest('/api/union-cms/opportunities', {
        method: 'POST',
        body: JSON.stringify({
          ...(form.id ? { id: form.id } : {}),
          title: form.title,
          category: form.category,
          eligibility: form.eligibility,
          sponsor: form.sponsor,
          fundingOrStipend: form.fundingOrStipend,
          deadlineLabel: form.deadlineLabel,
          statusLabel: form.statusLabel,
          summary: form.summary,
          checklist,
          endorsementNote: form.endorsementNote,
          published: form.published,
        }),
      });
      toast.success(form.id ? 'Opportunity updated' : 'Opportunity published');
      setForm(EMPTY_FORM);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save opportunity');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    try {
      await cmsJsonRequest(
        `/api/union-cms/opportunities?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: 'DELETE' }
      );
      toast.success('Opportunity deleted');
      if (form.id === deleteTarget.id) setForm(EMPTY_FORM);
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete opportunity');
    } finally {
      setIsSaving(false);
    }
  };

  const updateEndorsementStatus = async (
    id: string,
    status: 'APPROVED' | 'COMPLETED' | 'REJECTED'
  ) => {
    try {
      await cmsJsonRequest('/api/union-cms/inbox', {
        method: 'PATCH',
        body: JSON.stringify({ inboxType: 'endorsement-request', id, status }),
      });
      toast.success(`Endorsement marked ${status.toLowerCase()}`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update endorsement');
    }
  };

  return (
    <>
      <PageTopbar
        title="Scholarships & Inbox"
        subtitle="Publish grants & internships and process student union endorsement requests"
      />
      <PageContainer>
        <StudioWorkspaceNav
          publicHref="/services/scholarships-internships"
          publicLabel="View Scholarships"
          autoRefresh={autoRefresh}
        />

        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          <Button
            type="button"
            variant={tab === 'listings' ? 'default' : 'outline'}
            onClick={() => setTab('listings')}
          >
            Opportunities ({items.length})
          </Button>
          <Button
            type="button"
            variant={tab === 'endorsements' ? 'default' : 'outline'}
            onClick={() => setTab('endorsements')}
          >
            Endorsement Requests ({endorsements.length})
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
            initialPageKey="services-scholarships"
            lockPageFilter
            embedded
          />
        ) : tab === 'listings' ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-border bg-card p-4 shadow-xs lg:col-span-5 lg:sticky lg:top-20">
              <div className="space-y-3 border-b border-border pb-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">Published Pathways</h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setForm(EMPTY_FORM)}
                  >
                    <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                    Add Pathway
                  </Button>
                </div>

                <StudioSearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search scholarships or sponsors..."
                  ariaLabel="Filter scholarships and pathways"
                />
              </div>

              {isLoading ? (
                <StudioListSkeleton rows={4} withThumb={false} label="Loading opportunities..." />
              ) : filteredItems.length === 0 ? (
                <StudioEmptyState
                  icon={GraduationCap}
                  title={items.length === 0 ? 'No opportunities yet' : 'No matching pathways'}
                  description={
                    items.length === 0
                      ? 'Publish scholarships, internships, or research grants using the composer.'
                      : 'Adjust your search query to find a pathway.'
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
                        <div className="min-w-0">
                          <span className="text-[12px] font-semibold uppercase text-primary">
                            {item.category} · {item.statusLabel}
                          </span>
                          <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                            {item.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Deadline: {item.deadlineLabel} · {item._count?.endorsementRequests ?? 0}{' '}
                            requests
                          </p>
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
                {form.id ? 'Edit Opportunity' : 'Publish New Opportunity'}
              </h2>
              <form onSubmit={handleSave} className="mt-5 space-y-4">
                <div>
                  <Label htmlFor="opp-title">Program Title</Label>
                  <Input
                    id="opp-title"
                    required
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="opp-cat">Category</Label>
                    <select
                      id="opp-cat"
                      value={form.category}
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                      className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {OPPORTUNITY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="opp-elig">Eligibility</Label>
                    <select
                      id="opp-elig"
                      value={form.eligibility}
                      onChange={(e) => setForm((p) => ({ ...p, eligibility: e.target.value }))}
                      className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="All Students">All Students</option>
                      <option value="Undergraduate">Undergraduate</option>
                      <option value="Postgraduate">Postgraduate</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="opp-deadline">Deadline</Label>
                    <Input
                      id="opp-deadline"
                      required
                      value={form.deadlineLabel}
                      onChange={(e) => setForm((p) => ({ ...p, deadlineLabel: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="opp-sponsor">Sponsoring Partner</Label>
                    <Input
                      id="opp-sponsor"
                      required
                      value={form.sponsor}
                      onChange={(e) => setForm((p) => ({ ...p, sponsor: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="opp-funding">Funding / Stipend</Label>
                    <Input
                      id="opp-funding"
                      required
                      value={form.fundingOrStipend}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, fundingOrStipend: e.target.value }))
                      }
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <StudioRichTextarea
                  id="opp-summary"
                  label="Summary"
                  required
                  rows={2}
                  value={form.summary}
                  onChange={(summary) => setForm((p) => ({ ...p, summary }))}
                  placeholder="Outline program scope, stipend benefits, and selection timeline..."
                />

                <StudioListBuilder
                  id="opp-checklist"
                  label="Checklist Items"
                  value={form.checklistText}
                  onChange={(checklistText) => setForm((p) => ({ ...p, checklistText }))}
                  placeholder="e.g., Official academic transcript (3.2+ GPA)"
                  emptyHint="Optional: add required application documents or eligibility items."
                />

                <div>
                  <Label htmlFor="opp-note">Endorsement Instructions</Label>
                  <Input
                    id="opp-note"
                    required
                    value={form.endorsementNote}
                    onChange={(e) => setForm((p) => ({ ...p, endorsementNote: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>

                <StudioSwitch
                  id="opp-published"
                  checked={form.published}
                  onChange={(published) => setForm((p) => ({ ...p, published }))}
                  label="Visible on Public Site"
                  description="Published in the Scholarships & Internships directory"
                />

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
                        {form.id ? 'Update Opportunity' : 'Publish Opportunity'}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        ) : (
          <section className="rounded-lg border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-bold text-foreground">
              Student Endorsement Letter Requests
            </h2>
            {endorsements.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No endorsement requests submitted yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {endorsements.map((reqItem) => (
                  <div
                    key={reqItem.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {reqItem.studentName} ({reqItem.studentIdCode})
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {reqItem.opportunity?.title ?? reqItem.opportunityTitle ?? reqItem.opportunitySlug ?? 'Student Opportunity'} · Status: {reqItem.status}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => updateEndorsementStatus(reqItem.id, 'APPROVED')}
                      >
                        <Check className="mr-1 h-4 w-4 text-emerald-600" aria-hidden="true" />
                        Approve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => updateEndorsementStatus(reqItem.id, 'COMPLETED')}
                      >
                        <CheckCircle2 className="mr-1 h-4 w-4 text-primary" aria-hidden="true" />
                        Issued
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => updateEndorsementStatus(reqItem.id, 'REJECTED')}
                      >
                        <XCircle className="mr-1 h-4 w-4 text-destructive" aria-hidden="true" />
                        Decline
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
        title="Delete opportunity?"
        description={`Remove "${deleteTarget?.title ?? ''}" from the directory?`}
        confirmLabel="Delete"
        isPending={isSaving}
        onConfirm={confirmDelete}
      />
    </>
  );
}
