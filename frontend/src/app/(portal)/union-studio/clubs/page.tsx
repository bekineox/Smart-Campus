'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileSpreadsheet,
  Loader2,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/providers/toast-provider';
import { STUDENT_ORGANIZATIONS } from '@/features/landing/clubs-data';
import { UNION_PAGE_SECTIONS } from '@/features/union-cms/catalog-defaults';
import { type CmsPageBlockRecord, cmsJsonRequest } from '@/features/union-cms/client-api';
import { StudioPhotoField } from '@/features/union-cms/components/StudioPhotoField';
import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';
import {
  StudioEmptyState,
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
  imageUrl: string;
  imagePublicId?: string | null;
  imageAlt: string;
  featured: boolean;
  published: boolean;
  registrationOpen?: boolean;
  _count?: { registrations: number };
  isBuiltInDefault?: boolean;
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
  registrationOpen: boolean;
}

interface ClubsPresidentFormState {
  eyebrow: string;
  headline: string;
  subheadline: string;
  body: string;
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
}

const DEFAULT_CLUBS_PRESIDENT_SECTION =
  UNION_PAGE_SECTIONS.find(
    (s) => s.pageKey === 'community-clubs' && s.sectionKey === 'clubs-president',
  ) ?? UNION_PAGE_SECTIONS[0];

const DEFAULT_PRESIDENT_FORM: ClubsPresidentFormState = {
  eyebrow: DEFAULT_CLUBS_PRESIDENT_SECTION.eyebrow,
  headline: DEFAULT_CLUBS_PRESIDENT_SECTION.headline,
  subheadline: DEFAULT_CLUBS_PRESIDENT_SECTION.subheadline,
  body: DEFAULT_CLUBS_PRESIDENT_SECTION.body,
  imageUrl: DEFAULT_CLUBS_PRESIDENT_SECTION.imageUrl,
  imagePublicId: null,
  imageAlt: DEFAULT_CLUBS_PRESIDENT_SECTION.imageAlt,
};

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
  description: '',
  imageUrl: '/images/union/clubs-debate.jpg',
  imagePublicId: null,
  imageAlt: 'Student society gathering on campus',
  featured: false,
  published: true,
  registrationOpen: true,
};

function parseDefaultMemberCount(label: string): number {
  const match = label.match(/\d[\d,]*/);
  if (!match) return 40;
  return Number.parseInt(match[0].replace(/,/g, ''), 10) || 40;
}

function toPresidentForm(block?: CmsPageBlockRecord | null): ClubsPresidentFormState {
  if (!block) return DEFAULT_PRESIDENT_FORM;
  return {
    eyebrow: block.eyebrow ?? DEFAULT_PRESIDENT_FORM.eyebrow,
    headline: block.headline ?? DEFAULT_PRESIDENT_FORM.headline,
    subheadline: block.subheadline ?? DEFAULT_PRESIDENT_FORM.subheadline,
    body: block.body ?? DEFAULT_PRESIDENT_FORM.body,
    imageUrl: block.imageUrl ?? DEFAULT_PRESIDENT_FORM.imageUrl,
    imagePublicId: block.imagePublicId ?? null,
    imageAlt: block.imageAlt ?? DEFAULT_PRESIDENT_FORM.imageAlt,
  };
}

export default function UnionStudioClubsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<'clubs' | 'president' | 'registrations' | 'proposals' | 'page'>('clubs');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (
      requested === 'clubs' ||
      requested === 'president' ||
      requested === 'registrations' ||
      requested === 'proposals' ||
      requested === 'page'
    ) {
      setTab(requested);
    }
  }, []);
  const [clubs, setClubs] = useState<ClubRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [registrations, setRegistrations] = useState<ExportableClubMember[]>([]);
  const [presidentForm, setPresidentForm] =
    useState<ClubsPresidentFormState>(DEFAULT_PRESIDENT_FORM);
  const [hasCustomPresident, setHasCustomPresident] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [clubRegFilter, setClubRegFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [togglingClubKey, setTogglingClubKey] = useState<string | null>(null);
  const [selectedClubFilter, setSelectedClubFilter] = useState<string>('all');
  const [regSearch, setRegSearch] = useState('');
  const [regStatusFilter, setRegStatusFilter] = useState<'all' | 'PENDING' | 'APPROVED' | 'REJECTED'>(
    'all',
  );
  const [form, setForm] = useState<ClubFormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClubRecord | null>(null);
  const hasInitializedPresidentRef = useRef(false);

  const loadAll = useCallback(
    async (source: 'initial' | StudioRefreshSource = 'initial') => {
      try {
        const [clubsRes, inboxRes, blocksRes] = await Promise.all([
          cmsJsonRequest<{ items: ClubRecord[] }>('/api/union-cms/clubs'),
          cmsJsonRequest<{
            clubProposals?: ProposalRecord[];
            clubRegistrations?: ExportableClubMember[];
          }>('/api/union-cms/inbox'),
          cmsJsonRequest<{ blocks?: CmsPageBlockRecord[] }>(
            '/api/union-cms/blocks?pageKey=community-clubs',
          ).catch(() => ({ blocks: [] })),
        ]);
        setClubs(clubsRes.items);
        setProposals(Array.isArray(inboxRes.clubProposals) ? inboxRes.clubProposals : []);
        setRegistrations(
          Array.isArray(inboxRes.clubRegistrations) ? inboxRes.clubRegistrations : [],
        );
        const presidentBlock =
          (Array.isArray(blocksRes.blocks) ? blocksRes.blocks : []).find(
            (b) => b.pageKey === 'community-clubs' && b.sectionKey === 'clubs-president',
          ) ?? null;
        setHasCustomPresident(Boolean(presidentBlock));
        if (!hasInitializedPresidentRef.current) {
          setPresidentForm(toPresidentForm(presidentBlock));
          hasInitializedPresidentRef.current = true;
        }
      } catch (err) {
        if (source !== 'auto') {
          toast.error(err instanceof Error ? err.message : 'Unable to load clubs data');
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

  // Combine saved DB clubs with built-in published clubs so all public clubs appear in Studio
  const allDirectoryClubs = useMemo<ClubRecord[]>(() => {
    const savedNames = new Set(clubs.map((c) => c.name.trim().toLowerCase()));
    const builtInFallbacks: ClubRecord[] = STUDENT_ORGANIZATIONS.filter(
      (org) => !savedNames.has(org.name.trim().toLowerCase()),
    ).map((org) => ({
      id: org.id,
      slug: org.slug ?? org.id,
      name: org.name,
      category: org.category,
      department: org.deptLabel,
      statusLabel: org.statusLabel,
      meetingSchedule: org.meetingSchedule ?? 'Weekly Sessions',
      memberCount: parseDefaultMemberCount(org.memberLabel),
      description: org.description,
      leadContact: org.contact,
      imageUrl: org.cover,
      imagePublicId: null,
      imageAlt: org.name,
      featured: Boolean(org.featured),
      published: true,
      registrationOpen: org.registrationOpen ?? true,
      isBuiltInDefault: true,
    }));
    return [...clubs, ...builtInFallbacks];
  }, [clubs]);

  const filteredClubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allDirectoryClubs.filter((club) => {
      const isOpen = club.registrationOpen !== false;
      if (clubRegFilter === 'open' && !isOpen) return false;
      if (clubRegFilter === 'closed' && isOpen) return false;
      if (!q) return true;
      return (
        club.name.toLowerCase().includes(q) ||
        club.category.toLowerCase().includes(q) ||
        club.department.toLowerCase().includes(q)
      );
    });
  }, [allDirectoryClubs, searchQuery, clubRegFilter]);

  const clubGroups = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const reg of registrations) {
      const existing = map.get(reg.clubName);
      map.set(reg.clubName, {
        name: reg.clubName,
        count: (existing?.count ?? 0) + 1,
      });
    }
    for (const club of allDirectoryClubs) {
      if (!map.has(club.name)) {
        map.set(club.name, { name: club.name, count: 0 });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    );
  }, [registrations, allDirectoryClubs]);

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

  const toggleClubRegistration = async (club: ClubRecord) => {
    const nextOpen = club.registrationOpen === false;
    const nextStatusLabel = nextOpen
      ? club.statusLabel.toLowerCase().includes('closed')
        ? 'Open for Membership'
        : club.statusLabel
      : 'Registration Closed';

    setTogglingClubKey(club.id);
    try {
      await cmsJsonRequest('/api/union-cms/clubs', {
        method: 'POST',
        body: JSON.stringify({
          ...(club.isBuiltInDefault ? { slug: club.slug || club.id } : { id: club.id }),
          name: club.name,
          category: club.category,
          department: club.department,
          statusLabel: nextStatusLabel,
          meetingSchedule: club.meetingSchedule,
          memberCount: club.memberCount,
          leadContact: club.leadContact,
          description: club.description,
          imageUrl: club.imageUrl,
          imagePublicId: club.imagePublicId ?? null,
          imageAlt: club.imageAlt || club.name,
          featured: club.featured,
          published: club.published,
          registrationOpen: nextOpen,
        }),
      });
      toast.success(
        nextOpen
          ? `Registration opened for ${club.name}`
          : `Registration closed for ${club.name}`,
      );
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update registration status');
    } finally {
      setTogglingClubKey(null);
    }
  };

  const startEdit = (item: ClubRecord) => {
    setTab('clubs');
    setForm({
      id: item.isBuiltInDefault ? undefined : item.id,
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

  const handleSavePresident = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await cmsJsonRequest('/api/union-cms/blocks', {
        method: 'PUT',
        body: JSON.stringify({
          pageKey: 'community-clubs',
          sectionKey: 'clubs-president',
          eyebrow: presidentForm.eyebrow || null,
          headline: presidentForm.headline || null,
          subheadline: presidentForm.subheadline || null,
          body: presidentForm.body || null,
          ctaLabel: DEFAULT_CLUBS_PRESIDENT_SECTION.ctaLabel,
          ctaHref: DEFAULT_CLUBS_PRESIDENT_SECTION.ctaHref,
          imageUrl: presidentForm.imageUrl || null,
          imagePublicId: presidentForm.imagePublicId ?? null,
          imageAlt: presidentForm.imageAlt || presidentForm.headline || null,
        }),
      });
      setHasCustomPresident(true);
      toast.success('Clubs President profile saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save Clubs President profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetPresident = async () => {
    setIsSaving(true);
    try {
      await cmsJsonRequest(
        '/api/union-cms/blocks?pageKey=community-clubs&sectionKey=clubs-president',
        { method: 'DELETE' },
      );
      setHasCustomPresident(false);
      setPresidentForm(DEFAULT_PRESIDENT_FORM);
      toast.success('Clubs President profile reset to default');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to reset Clubs President profile');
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

  const exportLabel = selectedClubFilter === 'all' ? 'All Clubs' : selectedClubFilter;

  return (
    <>
      <PageTopbar
        title="Clubs & Proposals"
        subtitle="Manage all published clubs, registration status, Clubs President profile, and Excel exports"
      />
      <PageContainer>
        <StudioWorkspaceNav
          publicHref="/community/clubs"
          publicLabel="View Clubs Directory"
          autoRefresh={autoRefresh}
        />

        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          <Button
            type="button"
            variant={tab === 'clubs' ? 'default' : 'outline'}
            onClick={() => setTab('clubs')}
          >
            Published Clubs ({allDirectoryClubs.length})
          </Button>
          <Button
            type="button"
            variant={tab === 'president' ? 'default' : 'outline'}
            onClick={() => setTab('president')}
          >
            <ShieldCheck className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Clubs President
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
            initialPageKey="community-clubs"
            lockPageFilter
            embedded
          />
        ) : tab === 'clubs' ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-border bg-card p-4 shadow-xs lg:col-span-5 lg:sticky lg:top-20">
              <div className="space-y-3 border-b border-border pb-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">
                    All Published Clubs ({allDirectoryClubs.length})
                  </h2>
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

                <StudioSegmentedFilter
                  ariaLabel="Filter clubs by registration status"
                  value={clubRegFilter}
                  onChange={setClubRegFilter}
                  options={[
                    { key: 'all', label: 'All' },
                    { key: 'open', label: 'Reg Open' },
                    { key: 'closed', label: 'Reg Closed' },
                  ]}
                />
              </div>

              {isLoading ? (
                <StudioListSkeleton rows={4} label="Loading clubs..." />
              ) : filteredClubs.length === 0 ? (
                <StudioEmptyState
                  icon={Users}
                  title="No matching clubs"
                  description="Clear the search or registration status filter to view all clubs."
                />
              ) : (
                <div className="mt-3 max-h-[540px] divide-y divide-border overflow-y-auto pr-1">
                  {filteredClubs.map((club) => {
                    const isEditing =
                      (!club.isBuiltInDefault && form.id === club.id) ||
                      (club.isBuiltInDefault && !form.id && form.name === club.name);
                    const regCount = countRegistrationsForClub(club);
                    const isRegOpen = club.registrationOpen !== false;
                    const isToggling = togglingClubKey === club.id;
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
                            <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold uppercase">
                              <span className="text-primary">{club.category}</span>
                              {club.featured && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-700 dark:text-amber-300">
                                  <Star className="h-2.5 w-2.5" aria-hidden="true" />
                                  Featured
                                </span>
                              )}
                              {!club.published && (
                                <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                                  Hidden
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                              {club.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {club.department} · {club.meetingSchedule} · {regCount} registered
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isToggling}
                                onClick={() => toggleClubRegistration(club)}
                                aria-pressed={isRegOpen}
                                aria-label={
                                  isRegOpen
                                    ? `Close registration for ${club.name}`
                                    : `Open registration for ${club.name}`
                                }
                                title="Click to open or close student registration for this club"
                                className={cn(
                                  'inline-flex items-center gap-1 rounded px-2 py-0.5 text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-50',
                                  isRegOpen
                                    ? 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                                    : 'bg-muted text-muted-foreground hover:bg-muted/80',
                                )}
                              >
                                {isToggling ? (
                                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                ) : isRegOpen ? (
                                  <LockOpen className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                )}
                                <span>{isRegOpen ? 'Reg Open · Close' : 'Reg Closed · Open'}</span>
                              </button>
                            </div>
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
                            <FileSpreadsheet
                              className="h-4 w-4 text-emerald-600"
                              aria-hidden="true"
                            />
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
                          {!club.isBuiltInDefault && (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              aria-label={`Delete ${club.name}`}
                              onClick={() => setDeleteTarget(club)}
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

            <section className="rounded-lg border border-border bg-card p-6 shadow-xs lg:col-span-7">
              <h2 className="border-b border-border pb-3 text-xl font-semibold tracking-tight text-foreground">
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
                      {!CLUB_CATEGORIES.includes(
                        form.category as (typeof CLUB_CATEGORIES)[number],
                      ) &&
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
                    <Label htmlFor="club-status">Membership Status Label</Label>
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

                <StudioRichTextarea
                  id="club-desc"
                  label="Description"
                  required
                  rows={3}
                  value={form.description}
                  onChange={(description) => setForm((p) => ({ ...p, description }))}
                  placeholder="Describe the club's mission, weekly activities, and how students participate..."
                />

                <div className="space-y-3 rounded-lg border border-border bg-muted/10 p-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Student Registration Form &amp; Excel Roster
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      When open, students can register directly on the public Clubs page with Full
                      Name, AMU Student ID, Department, Year Level, Phone, and Email — exportable
                      per club as Excel (.xlsx) in the Member Registrations tab.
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
                  {(form.id || form.name) && (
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
        ) : tab === 'president' ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Live Preview Card (5 cols) */}
            <section className="rounded-lg border border-border bg-card p-5 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Public Page Preview (/community/clubs)
                </span>
                <span
                  className={cn(
                    'rounded px-2 py-0.5 text-[12px] font-semibold uppercase',
                    hasCustomPresident
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {hasCustomPresident ? 'Custom' : 'Default'}
                </span>
              </div>

              <div className="overflow-hidden rounded-[2px] border border-[#E6E2DA] bg-[#F4F0E8] text-foreground">
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#142438]">
                  <img
                    src={presidentForm.imageUrl || DEFAULT_PRESIDENT_FORM.imageUrl}
                    alt={presidentForm.imageAlt || presidentForm.headline}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="space-y-2 p-5">
                  <span className="block text-[12px] font-semibold uppercase tracking-[1.2px] text-[#83542C]">
                    {presidentForm.eyebrow || 'Clubs & Societies President'}
                  </span>
                  <h3 className="text-xl font-medium text-foreground">
                    {presidentForm.headline || 'President Name'}
                  </h3>
                  <p className="text-xs font-medium text-[#223146]">
                    {presidentForm.subheadline}
                  </p>
                  <p className="text-xs leading-relaxed text-[#667085]">{presidentForm.body}</p>
                </div>
              </div>
            </section>

            {/* Editor Form (7 cols) */}
            <section className="rounded-lg border border-border bg-card p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Overall Clubs &amp; Societies President
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Upload the portrait and profile of the student union officer overseeing all
                    university clubs on the Clubs &amp; Organizations page.
                  </p>
                </div>
                {hasCustomPresident && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSaving}
                    onClick={handleResetPresident}
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Reset to Default
                  </Button>
                )}
              </div>

              <form onSubmit={handleSavePresident} className="mt-5 space-y-4">
                <StudioPhotoField
                  idPrefix="clubs-president-photo"
                  label="Clubs President Portrait Photo"
                  aspectHint="4:5 Portrait Frame"
                  imageUrl={presidentForm.imageUrl}
                  imagePublicId={presidentForm.imagePublicId}
                  imageAlt={presidentForm.imageAlt}
                  onChange={(next) =>
                    setPresidentForm((p) => ({
                      ...p,
                      imageUrl: next.imageUrl,
                      imagePublicId: next.imagePublicId,
                      imageAlt: next.imageAlt ?? p.imageAlt,
                    }))
                  }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="clubs-president-name">President Full Name</Label>
                    <Input
                      id="clubs-president-name"
                      required
                      value={presidentForm.headline}
                      onChange={(e) =>
                        setPresidentForm((p) => ({ ...p, headline: e.target.value }))
                      }
                      placeholder="e.g., Bereket Solomon"
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="clubs-president-role">Title / Position</Label>
                    <Input
                      id="clubs-president-role"
                      required
                      value={presidentForm.eyebrow}
                      onChange={(e) =>
                        setPresidentForm((p) => ({ ...p, eyebrow: e.target.value }))
                      }
                      placeholder="e.g., Clubs & Societies President"
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="clubs-president-contact">Campus Office &amp; Contact</Label>
                  <Input
                    id="clubs-president-contact"
                    required
                    value={presidentForm.subheadline}
                    onChange={(e) =>
                      setPresidentForm((p) => ({ ...p, subheadline: e.target.value }))
                    }
                    placeholder="Main Campus · Student Union Annex Room 104 · clubs@amu.edu.et"
                    className="mt-1.5"
                  />
                </div>

                <StudioRichTextarea
                  id="clubs-president-bio"
                  label="Mandate & Welcome Message"
                  required
                  rows={4}
                  value={presidentForm.body}
                  onChange={(body) => setPresidentForm((p) => ({ ...p, body }))}
                  placeholder="Share how the Clubs & Societies office supports all student organizations across AMU..."
                />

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
                        Save Clubs President
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        ) : tab === 'registrations' ? (
          <section className="space-y-5 rounded-lg border border-border bg-card p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Club Member Registrations &amp; Excel Export
                </h2>
                <p className="text-xs text-muted-foreground">
                  Select any club below to view registered students and download its Excel (.xlsx)
                  or CSV roster.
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

            {clubGroups.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Filter registrations by club"
              >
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
                              'inline-flex rounded px-2 py-0.5 text-[12px] font-semibold uppercase',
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
                              <Check
                                className="mr-1 h-3.5 w-3.5 text-emerald-600"
                                aria-hidden="true"
                              />
                              Approve
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => reviewMemberRegistration(reg.id, 'REJECTED')}
                            >
                              <XCircle
                                className="mr-1 h-3.5 w-3.5 text-destructive"
                                aria-hidden="true"
                              />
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
          <section className="rounded-lg border border-border bg-card p-6">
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
                      <span className="text-[12px] font-semibold uppercase text-primary">
                        {prop.category} · {prop.reviewStatus}
                      </span>
                      <p className="mt-0.5 text-base font-semibold text-foreground">
                        {prop.clubName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Proposed by {prop.proposerName} ({prop.studentIdCode}) ·{' '}
                        {prop.proposerEmail}
                      </p>
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {prop.missionSummary}
                      </p>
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
