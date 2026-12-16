'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/providers/toast-provider';
import { cmsJsonRequest } from '@/features/union-cms/client-api';
import { StudioPhotoField } from '@/features/union-cms/components/StudioPhotoField';
import {
  StudioRichTextarea,
  StudioSearchInput,
  StudioSwitch,
  StudioWorkspaceNav,
} from '@/features/union-cms/components/StudioUiPrimitives';
import {
  exportClubMembersCsv,
  exportClubMembersXlsx,
  type ExportableClubMember,
} from '@/features/union-cms/utils/export-club-members';
import { cn } from '@/lib/utils';

interface ClubRecord {
  id: string;
  slug?: string;
  name: string;
  category: string;
  department: string;
  statusLabel: string;
  meetingSchedule: string;
  memberCount: number;
  description: string;
  leadContact: string;
  presidentName?: string | null;
  presidentPhotoUrl?: string | null;
  presidentPhotoPublicId?: string | null;
  imageUrl: string;
  imagePublicId?: string | null;
  imageAlt: string;
  featured: boolean;
  published: boolean;
  registrationOpen?: boolean;
  _count?: { registrations: number };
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
  presidentName: string;
  presidentPhotoUrl: string;
  presidentPhotoPublicId: string | null;
  description: string;
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  featured: boolean;
  published: boolean;
  registrationOpen: boolean;
}

const CLUB_CATEGORIES = [
  'Academic Clubs',
  'Technology Clubs',
  'Cultural Organizations',
  'Sports Clubs',
  'Arts and Creative Clubs',
  'Social and Volunteer Organizations',
  'Professional Societies',
] as const;

const EMPTY_FORM: ClubFormState = {
  name: '',
  category: CLUB_CATEGORIES[0],
  department: 'Main Campus',
  statusLabel: 'Open for Membership',
  meetingSchedule: 'Thursdays · 17:00',
  memberCount: '45',
  leadContact: 'clubs@amu.edu.et',
  presidentName: '',
  presidentPhotoUrl: '',
  presidentPhotoPublicId: null,
  description: '',
  imageUrl: '/images/union/clubs-debate.jpg',
  imagePublicId: null,
  imageAlt: 'Student society gathering on campus',
  featured: false,
  published: true,
  registrationOpen: true,
};

export default function UnionStudioClubsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<'clubs' | 'registrations' | 'proposals'>('clubs');
  const [clubs, setClubs] = useState<ClubRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [registrations, setRegistrations] = useState<ExportableClubMember[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClubFilter, setSelectedClubFilter] = useState<string>('all');
  const [regSearch, setRegSearch] = useState('');
  const [regStatusFilter, setRegStatusFilter] = useState<'all' | 'PENDING' | 'APPROVED' | 'REJECTED'>(
    'all',
  );
  const [form, setForm] = useState<ClubFormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClubRecord | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [clubsRes, inboxRes] = await Promise.all([
        cmsJsonRequest<{ items: ClubRecord[] }>('/api/union-cms/clubs'),
        cmsJsonRequest<{
          clubProposals?: ProposalRecord[];
          clubRegistrations?: ExportableClubMember[];
        }>('/api/union-cms/inbox'),
      ]);
      setClubs(clubsRes.items);
      setProposals(Array.isArray(inboxRes.clubProposals) ? inboxRes.clubProposals : []);
      setRegistrations(
        Array.isArray(inboxRes.clubRegistrations) ? inboxRes.clubRegistrations : [],
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load clubs data');
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredClubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clubs;
    return clubs.filter(
      (club) =>
        club.name.toLowerCase().includes(q) ||
        club.category.toLowerCase().includes(q) ||
        club.department.toLowerCase().includes(q),
    );
  }, [clubs, searchQuery]);

  const clubGroups = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const reg of registrations) {
      const existing = map.get(reg.clubName);
      map.set(reg.clubName, {
        name: reg.clubName,
        count: (existing?.count ?? 0) + 1,
      });
    }
    for (const club of clubs) {
      if (!map.has(club.name)) {
        map.set(club.name, { name: club.name, count: 0 });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [registrations, clubs]);

  const filteredRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    return registrations.filter((reg) => {
      if (selectedClubFilter !== 'all' && reg.clubName !== selectedClubFilter) return false;
      if (regStatusFilter !== 'all' && reg.status !== regStatusFilter) return false;
      if (!q) return true;
      return (
        reg.studentName.toLowerCase().includes(q) ||
        reg.studentIdCode.toLowerCase().includes(q) ||
        reg.department.toLowerCase().includes(q) ||
        reg.clubName.toLowerCase().includes(q)
      );
    });
  }, [registrations, selectedClubFilter, regStatusFilter, regSearch]);

  const countRegistrationsForClub = (club: ClubRecord) =>
    registrations.filter(
      (r) =>
        r.clubName.toLowerCase() === club.name.toLowerCase() ||
        (club.slug && r.clubSlug === club.slug),
    ).length || (club._count?.registrations ?? 0);

  const handleExportClubExcel = (clubName: string, list: ExportableClubMember[]) => {
    if (list.length === 0) {
      toast.error(`No student registrations yet for ${clubName}`);
      return;
    }
    const ok = exportClubMembersXlsx(clubName, list);
    if (ok) {
      toast.success(`Exported ${list.length} member(s) for ${clubName} (.xlsx)`);
    }
  };

  const handleExportClubCsv = (clubName: string, list: ExportableClubMember[]) => {
    if (list.length === 0) {
      toast.error(`No student registrations yet for ${clubName}`);
      return;
    }
    const ok = exportClubMembersCsv(clubName, list);
    if (ok) {
      toast.success(`Exported ${list.length} member(s) for ${clubName} (.csv)`);
    }
  };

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
      presidentName: item.presidentName ?? '',
      presidentPhotoUrl: item.presidentPhotoUrl ?? '',
      presidentPhotoPublicId: item.presidentPhotoPublicId ?? null,
      description: item.description,
      imageUrl: item.imageUrl,
      imagePublicId: item.imagePublicId ?? null,
      imageAlt: item.imageAlt,
      featured: item.featured,
      published: item.published,
      registrationOpen: item.registrationOpen ?? true,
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
          presidentName: form.presidentName.trim() || null,
          presidentPhotoUrl: form.presidentPhotoUrl.trim() || null,
          presidentPhotoPublicId: form.presidentPhotoPublicId,
          description: form.description,
          imageUrl: form.imageUrl,
          imagePublicId: form.imagePublicId,
          imageAlt: form.imageAlt || form.name,
          featured: form.featured,
          published: form.published,
          registrationOpen: form.registrationOpen,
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

  const reviewMemberRegistration = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await cmsJsonRequest('/api/union-cms/inbox', {
        method: 'PATCH',
        body: JSON.stringify({ inboxType: 'club-registration', id, status }),
      });
      toast.success(`Member registration ${status.toLowerCase()}`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update registration');
    }
  };

  const exportLabel =
    selectedClubFilter === 'all' ? 'All Clubs' : selectedClubFilter;

  return (
    <>
      <Topbar
        title="Clubs & Proposals"
        subtitle="Manage chartered societies, student member registrations, Excel exports, and charter proposals"
      />
      <PageContainer>
        <StudioWorkspaceNav publicHref="/community/clubs" publicLabel="View Clubs Directory" />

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
            variant={tab === 'registrations' ? 'default' : 'outline'}
            onClick={() => setTab('registrations')}
          >
            <Users className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Member Registrations ({registrations.length})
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
            <section className="rounded-xl border border-border bg-card p-4 lg:col-span-5 lg:sticky lg:top-20">
              <div className="space-y-3 border-b border-border pb-3">
                <div className="flex items-center justify-between">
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

                <StudioSearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search clubs by name or campus..."
                  ariaLabel="Filter clubs directory"
                />
              </div>

              {isLoading ? (
                <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Loading clubs...
                </div>
              ) : filteredClubs.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {clubs.length === 0
                    ? 'No custom club records saved yet.'
                    : 'No clubs match your filter.'}
                </p>
              ) : (
                <div className="mt-3 max-h-[540px] divide-y divide-border overflow-y-auto pr-1">
                  {filteredClubs.map((club) => {
                    const isEditing = form.id === club.id;
                    const regCount = countRegistrationsForClub(club);
                    const clubMembers = registrations.filter(
                      (r) =>
                        r.clubName.toLowerCase() === club.name.toLowerCase() ||
                        (club.slug && r.clubSlug === club.slug),
                    );
                    return (
                      <div
                        key={club.id}
                        className={cn(
                          'flex items-start justify-between gap-2 rounded-lg px-2 py-3 transition-colors',
                          isEditing && 'bg-primary/5 ring-1 ring-primary/25',
                        )}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <img
                            src={club.imageUrl}
                            alt=""
                            aria-hidden="true"
                            className="h-11 w-14 shrink-0 rounded border border-border object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase">
                              <span className="text-primary">{club.category}</span>
                              {club.featured && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-700 dark:text-amber-300">
                                  <Star className="h-2.5 w-2.5" aria-hidden="true" />
                                  Featured
                                </span>
                              )}
                              <span
                                className={cn(
                                  'rounded px-1.5 py-0.5',
                                  club.registrationOpen === false
                                    ? 'bg-muted text-muted-foreground'
                                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
                                )}
                              >
                                {club.registrationOpen === false ? 'Reg Closed' : 'Reg Open'}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                              {club.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {club.department} · {club.meetingSchedule} · {regCount} registered
                            </p>
                            {(club.presidentName || club.presidentPhotoUrl) && (
                              <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                {club.presidentPhotoUrl && (
                                  <img
                                    src={club.presidentPhotoUrl}
                                    alt={club.presidentName || `${club.name} president`}
                                    className="h-4 w-4 rounded-full border border-border object-cover"
                                  />
                                )}
                                <span className="truncate">
                                  President: {club.presidentName || 'Assigned'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            title={`Export ${club.name} members to Excel`}
                            aria-label={`Export Excel for ${club.name}`}
                            onClick={() => handleExportClubExcel(club.name, clubMembers)}
                          >
                            <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                          </Button>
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
                    );
                  })}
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
                      {!CLUB_CATEGORIES.includes(form.category as (typeof CLUB_CATEGORIES)[number]) &&
                        form.category && <option value={form.category}>{form.category}</option>}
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

                <div className="space-y-4 rounded-xl border border-border bg-muted/10 p-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Club President Profile
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Optional portrait &amp; name featured on the public Clubs &amp; Organizations directory.
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="club-president-name">Club President Name</Label>
                    <Input
                      id="club-president-name"
                      value={form.presidentName}
                      onChange={(e) => setForm((p) => ({ ...p, presidentName: e.target.value }))}
                      placeholder="e.g., Bereket Solomon"
                      className="mt-1.5 bg-background"
                    />
                  </div>
                  <StudioPhotoField
                    idPrefix="club-president-photo"
                    label="Club President Photo"
                    aspectHint="4:5 Portrait Frame"
                    imageUrl={form.presidentPhotoUrl}
                    imagePublicId={form.presidentPhotoPublicId}
                    showAltInput={false}
                    onChange={(next) =>
                      setForm((p) => ({
                        ...p,
                        presidentPhotoUrl: next.imageUrl,
                        presidentPhotoPublicId: next.imagePublicId,
                      }))
                    }
                  />
                </div>

                <StudioRichTextarea
                  id="club-desc"
                  label="Description"
                  required
                  rows={3}
                  value={form.description}
                  onChange={(description) => setForm((p) => ({ ...p, description }))}
                  placeholder="Describe the club's mission, weekly activities, and how students participate..."
                />

                <div className="space-y-3 rounded-xl border border-border bg-muted/10 p-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Student Registration Form &amp; Excel Roster
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      When open, students can register directly on the public Clubs page with Full Name,
                      AMU Student ID, Department, Year Level, Phone, and Email — exportable per club
                      as Excel (.xlsx) in the Member Registrations tab.
                    </p>
                  </div>
                  <StudioSwitch
                    id="club-registration-open"
                    checked={form.registrationOpen}
                    onChange={(registrationOpen) => setForm((p) => ({ ...p, registrationOpen }))}
                    label="Open Student Registration Form"
                    description="Students can submit membership registration for this club"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <StudioSwitch
                    id="club-featured"
                    checked={form.featured}
                    onChange={(featured) => setForm((p) => ({ ...p, featured }))}
                    label="Featured Society"
                    description="Spotlighted at the top of Clubs & Organizations"
                  />
                  <StudioSwitch
                    id="club-published"
                    checked={form.published}
                    onChange={(published) => setForm((p) => ({ ...p, published }))}
                    label="Visible in Public Directory"
                    description="Published to students on /community/clubs"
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
                        {form.id ? 'Update Club' : 'Save Club'}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        ) : tab === 'registrations' ? (
          <section className="space-y-5 rounded-xl border border-border bg-card p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Club Member Registrations &amp; Excel Export
                </h2>
                <p className="text-xs text-muted-foreground">
                  Select any club below to view registered students and download its Excel (.xlsx) or
                  CSV roster.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleExportClubExcel(exportLabel, filteredRegistrations)}
                >
                  <FileSpreadsheet className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Export Excel (.xlsx)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleExportClubCsv(exportLabel, filteredRegistrations)}
                >
                  <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Export CSV
                </Button>
              </div>
            </div>

            {/* Per-Club Quick Filter Chips */}
            {clubGroups.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter registrations by club">
                <button
                  type="button"
                  onClick={() => setSelectedClubFilter('all')}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    selectedClubFilter === 'all'
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-background text-foreground hover:bg-muted',
                  )}
                >
                  All Clubs ({registrations.length})
                </button>
                {clubGroups.map((group) => (
                  <button
                    key={group.name}
                    type="button"
                    onClick={() => setSelectedClubFilter(group.name)}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      selectedClubFilter === group.name
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-background text-foreground hover:bg-muted',
                    )}
                  >
                    {group.name} ({group.count})
                  </button>
                ))}
              </div>
            )}

            {/* Search + Status Filters */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <StudioSearchInput
                  value={regSearch}
                  onChange={setRegSearch}
                  placeholder="Search by student name, ID, department, or club..."
                  ariaLabel="Search club member registrations"
                />
              </div>
              <select
                aria-label="Filter registration status"
                value={regStatusFilter}
                onChange={(e) =>
                  setRegStatusFilter(
                    e.target.value as 'all' | 'PENDING' | 'APPROVED' | 'REJECTED',
                  )
                }
                className="h-8 rounded-md border border-input bg-background px-3 text-xs text-foreground"
              >
                <option value="all">All Statuses</option>
                <option value="PENDING">Pending Review</option>
                <option value="APPROVED">Approved Members</option>
                <option value="REJECTED">Declined</option>
              </select>
            </div>

            {filteredRegistrations.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {registrations.length === 0
                  ? 'No students have registered for clubs yet. Registrations from /community/clubs will appear here.'
                  : 'No member registrations match your current filter.'}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Student</th>
                      <th className="px-4 py-3 font-semibold">Club</th>
                      <th className="px-4 py-3 font-semibold">Department &amp; Year</th>
                      <th className="px-4 py-3 font-semibold">Contact</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredRegistrations.map((reg) => (
                      <tr key={reg.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-foreground">{reg.studentName}</p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {reg.studentIdCode}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-foreground">
                          {reg.clubName}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          <p className="text-foreground">{reg.department}</p>
                          <p>{reg.yearLevel}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {reg.phone && <p>{reg.phone}</p>}
                          {reg.email && <p>{reg.email}</p>}
                          {!reg.phone && !reg.email && <span>—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              'inline-flex rounded px-2 py-0.5 text-[11px] font-semibold uppercase',
                              reg.status === 'APPROVED'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : reg.status === 'REJECTED'
                                  ? 'bg-destructive/15 text-destructive'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                            )}
                          >
                            {reg.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => reviewMemberRegistration(reg.id, 'APPROVED')}
                            >
                              <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                              Approve
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => reviewMemberRegistration(reg.id, 'REJECTED')}
                            >
                              <XCircle className="mr-1 h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                              Decline
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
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
