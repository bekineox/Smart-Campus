'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Pencil, Plus, Save, Trash2, XCircle } from 'lucide-react';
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

interface ClubRecord {
  id: string;
  name: string;
  category: string;
  department: string;
  statusLabel: string;
  meetingSchedule: string;
  memberCount: number;
  description: string;
  leadContact: string;
  imageUrl: string;
  imagePublicId?: string | null;
  imageAlt: string;
  featured: boolean;
  published: boolean;
}

interface ProposalRecord {
  id: string;
  clubName: string;
  category: string;
  proposerName: string;
  proposerEmail: string;
  studentIdCode: string;
  missionSummary: string;
  reviewStatus: string;
  createdAt: string;
}

interface ClubFormState {
  id?: string;
  name: string;
  category: string;
  department: string;
  statusLabel: string;
  meetingSchedule: string;
  memberCount: string;
  leadContact: string;
  description: string;
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  featured: boolean;
  published: boolean;
}

const CLUB_CATEGORIES = [
  'Academic',
  'Technology',
  'Arts & Culture',
  'Sports',
  'Volunteering',
] as const;

const EMPTY_FORM: ClubFormState = {
  name: '',
  category: CLUB_CATEGORIES[0],
  department: 'Main Campus',
  statusLabel: 'Open for Membership',
  meetingSchedule: 'Thursdays · 17:00',
  memberCount: '45',
  leadContact: 'clubs@amu.edu.et',
  description: '',
  imageUrl: '/images/union/clubs-debate.jpg',
  imagePublicId: null,
  imageAlt: 'Student society gathering on campus',
  featured: false,
  published: true,
};

export default function UnionStudioClubsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<'clubs' | 'proposals'>('clubs');
  const [clubs, setClubs] = useState<ClubRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [form, setForm] = useState<ClubFormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClubRecord | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [clubsRes, inboxRes] = await Promise.all([
        cmsJsonRequest<{ items: ClubRecord[] }>('/api/union-cms/clubs'),
        cmsJsonRequest<{ clubProposals: ProposalRecord[] }>('/api/union-cms/inbox'),
      ]);
      setClubs(clubsRes.items);
      setProposals(inboxRes.clubProposals);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load clubs data');
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const startEdit = (item: ClubRecord) => {
    setTab('clubs');
    setForm({
      id: item.id,
      name: item.name,
      category: item.category,
      department: item.department,
      statusLabel: item.statusLabel,
      meetingSchedule: item.meetingSchedule,
      memberCount: String(item.memberCount),
      leadContact: item.leadContact,
      description: item.description,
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
      await cmsJsonRequest('/api/union-cms/clubs', {
        method: 'POST',
        body: JSON.stringify({
          ...(form.id ? { id: form.id } : {}),
          name: form.name,
          category: form.category,
          department: form.department,
          statusLabel: form.statusLabel,
          meetingSchedule: form.meetingSchedule,
          memberCount: Math.max(0, Number(form.memberCount) || 0),
          leadContact: form.leadContact,
          description: form.description,
          imageUrl: form.imageUrl,
          imagePublicId: form.imagePublicId,
          imageAlt: form.imageAlt || form.name,
          featured: form.featured,
          published: form.published,
        }),
      });
      toast.success(form.id ? 'Club updated' : 'Club published');
      setForm(EMPTY_FORM);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save club');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    try {
      await cmsJsonRequest(`/api/union-cms/clubs?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      toast.success('Club deleted');
      if (form.id === deleteTarget.id) setForm(EMPTY_FORM);
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete club');
    } finally {
      setIsSaving(false);
    }
  };

  const reviewProposal = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await cmsJsonRequest('/api/union-cms/inbox', {
        method: 'PATCH',
        body: JSON.stringify({ inboxType: 'club-proposal', id, status }),
      });
      toast.success(`Club proposal ${status.toLowerCase()}`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update proposal');
    }
  };

  return (
    <>
      <Topbar
        title="Clubs & Proposals"
        subtitle="Update chartered societies and review new student organization charters"
      />
      <PageContainer>
        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          <Button
            type="button"
            variant={tab === 'clubs' ? 'default' : 'outline'}
            onClick={() => setTab('clubs')}
          >
            Chartered Clubs ({clubs.length})
          </Button>
          <Button
            type="button"
            variant={tab === 'proposals' ? 'default' : 'outline'}
            onClick={() => setTab('proposals')}
          >
            New Charter Proposals ({proposals.length})
          </Button>
        </div>

        {tab === 'clubs' ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-border bg-card p-5 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h1 className="text-base font-semibold text-foreground">Directory Entries</h1>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setForm(EMPTY_FORM)}
                >
                  <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                  Add Club
                </Button>
              </div>
              {isLoading ? (
                <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Loading clubs...
                </div>
              ) : clubs.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No custom club records saved yet.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-border">
                  {clubs.map((club) => (
                    <div key={club.id} className="flex items-start justify-between gap-2 py-3">
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase text-primary">
                          {club.category} · {club.statusLabel}
                        </span>
                        <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                          {club.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {club.department} · {club.meetingSchedule}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Edit ${club.name}`}
                          onClick={() => startEdit(club)}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${club.name}`}
                          onClick={() => setDeleteTarget(club)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-6 lg:col-span-7">
              <h2 className="border-b border-border pb-3 text-lg font-bold text-foreground">
                {form.id ? 'Edit Club' : 'Publish New Club'}
              </h2>
              <form onSubmit={handleSave} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="club-name">Organization Name</Label>
                    <Input
                      id="club-name"
                      required
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="club-cat">Category</Label>
                    <select
                      id="club-cat"
                      value={form.category}
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                      className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {CLUB_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="club-dept">Department / Campus</Label>
                    <Input
                      id="club-dept"
                      required
                      value={form.department}
                      onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="club-schedule">Meeting Schedule</Label>
                    <Input
                      id="club-schedule"
                      required
                      value={form.meetingSchedule}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, meetingSchedule: e.target.value }))
                      }
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="club-members">Active Members</Label>
                    <Input
                      id="club-members"
                      type="number"
                      min={0}
                      value={form.memberCount}
                      onChange={(e) => setForm((p) => ({ ...p, memberCount: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="club-status">Membership Status</Label>
                    <Input
                      id="club-status"
                      required
                      value={form.statusLabel}
                      onChange={(e) => setForm((p) => ({ ...p, statusLabel: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="club-contact">Officer Contact</Label>
                    <Input
                      id="club-contact"
                      required
                      value={form.leadContact}
                      onChange={(e) => setForm((p) => ({ ...p, leadContact: e.target.value }))}
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <StudioPhotoField
                  idPrefix="club-photo"
                  label="Club Cover Photo"
                  aspectHint="4:3 Society Cover"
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
                  <Label htmlFor="club-desc">Description</Label>
                  <Textarea
                    id="club-desc"
                    required
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>

                <div className="flex flex-wrap gap-6 text-sm">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                    />
                    <span>Featured Society</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.published}
                      onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                    />
                    <span>Visible in Public Directory</span>
                  </label>
                </div>

                <div className="flex justify-end border-t border-border pt-4">
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                        {form.id ? 'Update Club' : 'Save Club'}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        ) : (
          <section className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-bold text-foreground">
              Incoming Club Charter Proposals
            </h2>
            {proposals.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No student charter proposals submitted yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {proposals.map((prop) => (
                  <div
                    key={prop.id}
                    className="flex flex-wrap items-start justify-between gap-4 py-4"
                  >
                    <div className="max-w-2xl">
                      <span className="text-[11px] font-semibold uppercase text-primary">
                        {prop.category} · {prop.reviewStatus}
                      </span>
                      <p className="mt-0.5 text-base font-semibold text-foreground">
                        {prop.clubName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Proposed by {prop.proposerName} ({prop.studentIdCode}) · {prop.proposerEmail}
                      </p>
                      <p className="mt-1.5 text-sm text-muted-foreground">{prop.missionSummary}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => reviewProposal(prop.id, 'APPROVED')}
                      >
                        <Check className="mr-1 h-4 w-4 text-emerald-600" aria-hidden="true" />
                        Approve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => reviewProposal(prop.id, 'REJECTED')}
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
        title="Delete organization?"
        description={`Remove "${deleteTarget?.name ?? ''}" from the Clubs directory?`}
        confirmLabel="Delete"
        isPending={isSaving}
        onConfirm={confirmDelete}
      />
    </>
  );
}
