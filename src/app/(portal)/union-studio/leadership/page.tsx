'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, Plus, Save, Trash2 } from 'lucide-react';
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
  roleTitle: 'Student Union President',
  campus: 'Main Campus',
  bio: '',
  photoUrl: '/images/union/representation-assembly.jpg',
  photoPublicId: null,
  displayOrder: '1',
  isActive: true,
};

export default function UnionStudioLeadershipPage() {
  const toast = useToast();
  const [items, setItems] = useState<LeaderRecord[]>([]);
  const [form, setForm] = useState<LeaderFormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LeaderRecord | null>(null);

  const loadLeaders = useCallback(async () => {
    try {
      const res = await cmsJsonRequest<{ items: LeaderRecord[] }>('/api/union-cms/leaders');
      setItems(res.items);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load leadership roster');
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadLeaders();
  }, [loadLeaders]);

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
      <Topbar
        title="Leadership Roster"
        subtitle="Manage Student Union President & Executive Cabinet portraits, titles, and bios"
      />
      <PageContainer>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <section className="rounded-xl border border-border bg-card p-5 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h1 className="text-base font-semibold text-foreground">
                Executive Cabinet ({items.length})
              </h1>
              <Button type="button" size="sm" variant="outline" onClick={() => setForm(EMPTY_FORM)}>
                <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                Add Officer
              </Button>
            </div>

            {isLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Loading roster...
              </div>
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No custom officers added yet.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-border">
                {items.map((leader) => (
                  <div key={leader.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={leader.photoUrl}
                        alt={leader.name}
                        className="h-11 w-11 shrink-0 rounded-md object-cover border border-border"
                      />
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase text-primary">
                          #{leader.displayOrder} · {leader.campus}
                        </span>
                        <p className="truncate text-sm font-semibold text-foreground">
                          {leader.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{leader.roleTitle}</p>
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
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-card p-6 lg:col-span-7">
            <h2 className="border-b border-border pb-3 text-lg font-bold text-foreground">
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

              <div>
                <Label htmlFor="leader-bio">Short Mandate Bio</Label>
                <Textarea
                  id="leader-bio"
                  required
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                  className="mt-1.5"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                <span>Show on About Us Leadership section</span>
              </label>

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
                      {form.id ? 'Update Officer' : 'Save Officer'}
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
        title="Remove officer profile?"
        description={`Remove "${deleteTarget?.name ?? ''}" from the Executive Cabinet roster?`}
        confirmLabel="Remove"
        isPending={isSaving}
        onConfirm={confirmDelete}
      />
    </>
  );
}
