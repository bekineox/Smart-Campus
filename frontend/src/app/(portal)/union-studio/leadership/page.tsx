'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Pencil, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { cn } from '@/lib/utils';

interface LeaderRecord {
  id: string;
  name: string;
  roleTitle: string;
  campus: string;
  bio: string;
  photoUrl: string;
  photoPublicId?: string | null;
  displayOrder: number;
  isActive: boolean;
}

interface LeaderFormState {
  id?: string;
  name: string;
  roleTitle: string;
  campus: string;
  bio: string;
  photoUrl: string;
  photoPublicId: string | null;
  displayOrder: string;
  isActive: boolean;
}

const EMPTY_FORM: LeaderFormState = {
  name: '',
  roleTitle: 'All-Campus Student Union President',
  campus: 'All Six Campuses',
  bio: '',
  photoUrl: '/images/union/representation-assembly.jpg',
  photoPublicId: null,
  displayOrder: '1',
  isActive: true,
};

export default function UnionStudioLeadershipPage() {
  const toast = useToast();
  const [tab, setTab] = useState<'leadership' | 'page'>('leadership');
  const [items, setItems] = useState<LeaderRecord[]>([]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'leadership' || requested === 'page') {
      setTab(requested);
    }
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState<LeaderFormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LeaderRecord | null>(null);

  const loadLeaders = useCallback(
    async (source: 'initial' | StudioRefreshSource = 'initial') => {
      try {
        const res = await cmsJsonRequest<{ items: LeaderRecord[] }>('/api/union-cms/leaders');
        setItems(res.items);
      } catch (err) {
        if (source !== 'auto') {
          toast.error(err instanceof Error ? err.message : 'Unable to load leadership roster');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    void loadLeaders('initial');
  }, [loadLeaders]);

  const autoRefresh = useStudioAutoRefresh({
    onRefresh: (source) => loadLeaders(source),
    pauseWhen: isSaving,
    initialSynced: !isLoading,
  });

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.roleTitle.toLowerCase().includes(q) ||
        l.campus.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const startEdit = (item: LeaderRecord) => {
    setForm({
      id: item.id,
      name: item.name,
      roleTitle: item.roleTitle,
      campus: item.campus,
      bio: item.bio,
      photoUrl: item.photoUrl,
      photoPublicId: item.photoPublicId ?? null,
      displayOrder: String(item.displayOrder),
      isActive: item.isActive,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await cmsJsonRequest('/api/union-cms/leaders', {
        method: 'POST',
        body: JSON.stringify({
          ...(form.id ? { id: form.id } : {}),
          name: form.name,
          roleTitle: form.roleTitle,
          campus: form.campus,
          bio: form.bio,
          photoUrl: form.photoUrl,
          photoPublicId: form.photoPublicId,
          displayOrder: Math.max(0, Number(form.displayOrder) || 0),
          isActive: form.isActive,
        }),
      });
      toast.success(form.id ? 'Executive profile updated' : 'Executive added to roster');
      setForm(EMPTY_FORM);
      await loadLeaders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save executive profile');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    try {
      await cmsJsonRequest(`/api/union-cms/leaders?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      toast.success('Executive profile deleted');
      if (form.id === deleteTarget.id) setForm(EMPTY_FORM);
      setDeleteTarget(null);
      await loadLeaders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete executive profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <PageTopbar
        title="Leadership Roster"
        subtitle="Manage All-Campus Student Union President (#1 at top of About Us) & Executive Cabinet portraits"
      />
      <PageContainer>
        <StudioWorkspaceNav
          publicHref="/about"
          publicLabel="View About Page"
          autoRefresh={autoRefresh}
        />

        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          <Button
            type="button"
            variant={tab === 'leadership' ? 'default' : 'outline'}
            onClick={() => setTab('leadership')}
          >
            Leadership Roster ({items.length})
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
          <UnionStudioPagesEditor initialPageKey="about" lockPageFilter embedded />
        ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <section className="rounded-lg border border-border bg-card p-4 shadow-xs lg:col-span-5 lg:sticky lg:top-20">
            <div className="space-y-3 border-b border-border pb-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Executive Cabinet ({items.length})
                </h2>
                <Button type="button" size="sm" variant="outline" onClick={() => setForm(EMPTY_FORM)}>
                  <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                  Add Officer
                </Button>
              </div>

              <StudioSearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search officers by name or role..."
                ariaLabel="Filter leadership roster"
              />
            </div>

            {isLoading ? (
              <StudioListSkeleton rows={4} label="Loading leadership roster..." />
            ) : filteredItems.length === 0 ? (
              <StudioEmptyState
                icon={ShieldCheck}
                title={items.length === 0 ? 'No officers added yet' : 'No matching officers'}
                description={
                  items.length === 0
                    ? 'Add the Student Union President and Executive Cabinet members.'
                    : 'Adjust your search query to find an officer.'
                }
              />
            ) : (
              <div className="mt-3 max-h-[540px] divide-y divide-border overflow-y-auto pr-1">
                {filteredItems.map((leader) => {
                  const isEditing = form.id === leader.id;
                  return (
                    <div
                      key={leader.id}
                      className={cn(
                        'flex items-start justify-between gap-3 rounded-lg px-2 py-3 transition-colors',
                        isEditing && 'bg-primary/5 ring-1 ring-primary/25'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={leader.photoUrl}
                          alt={leader.name}
                          className="h-12 w-10 shrink-0 rounded-md border border-border object-cover"
                        />
                        <div className="min-w-0">
                          <span className="text-[12px] font-semibold uppercase text-primary">
                            #{leader.displayOrder} · {leader.campus}
                          </span>
                          <p className="truncate text-sm font-semibold text-foreground">
                            {leader.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {leader.roleTitle}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Edit ${leader.name}`}
                          onClick={() => startEdit(leader)}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${leader.name}`}
                          onClick={() => setDeleteTarget(leader)}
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
              {form.id ? 'Edit Officer Profile' : 'Add Executive Officer'}
            </h2>
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="leader-name">Full Name</Label>
                  <Input
                    id="leader-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Meron Tadesse"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="leader-role">Office / Role Title</Label>
                  <Input
                    id="leader-role"
                    required
                    value={form.roleTitle}
                    onChange={(e) => setForm((p) => ({ ...p, roleTitle: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="leader-campus">Campus</Label>
                  <Input
                    id="leader-campus"
                    required
                    value={form.campus}
                    onChange={(e) => setForm((p) => ({ ...p, campus: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="leader-order">Display Order</Label>
                  <Input
                    id="leader-order"
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                    className="mt-1.5"
                  />
                </div>
              </div>

              <StudioPhotoField
                idPrefix="leader-photo"
                label="Official Portrait Photo"
                aspectHint="4:5 Portrait Frame"
                imageUrl={form.photoUrl}
                imagePublicId={form.photoPublicId}
                showAltInput={false}
                onChange={(next) =>
                  setForm((p) => ({
                    ...p,
                    photoUrl: next.imageUrl,
                    photoPublicId: next.imagePublicId,
                  }))
                }
              />

              <StudioRichTextarea
                id="leader-bio"
                label="Short Mandate Bio"
                required
                rows={3}
                value={form.bio}
                onChange={(bio) => setForm((p) => ({ ...p, bio }))}
                placeholder="Summarize the officer's mandate, campus focus, and student initiatives..."
              />

              <StudioSwitch
                id="leader-active"
                checked={form.isActive}
                onChange={(isActive) => setForm((p) => ({ ...p, isActive }))}
                label="Show on About Us Leadership section"
                description="Controls public visibility in the Executive Cabinet roster"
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
                      {form.id ? 'Update Officer' : 'Save Officer'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </section>
        </div>
        )}
      </PageContainer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Remove officer profile?"
        description={`Remove "${deleteTarget?.name ?? ''}" from the Executive Cabinet roster?`}
        confirmLabel="Remove"
        isPending={isSaving}
        onConfirm={confirmDelete}
      />
    </>
  );
}
