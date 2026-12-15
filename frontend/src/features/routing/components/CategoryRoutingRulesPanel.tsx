'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, Plus, RotateCcw, Route, Sparkles, Trash2 } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { useToast } from '@/components/providers/toast-provider';
import {
  CORE_CATEGORIES,
  broadcastCategoriesUpdated,
  formatCategoryLabel,
  getCoreCategoryMeta,
  toCategoryKey,
} from '@/features/issues/utils/categories';

export interface RoutingRuleView {
  category: string;
  departmentId: string | null;
  departmentName: string | null;
  autoAssign: boolean;
  isConfigured: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

interface RoutingRulesResponse {
  rules: RoutingRuleView[];
  departments: Array<{ id: string; name: string; isOperational: boolean }>;
}

function getRoutingCategoryDisplay(category: string): string {
  const core = getCoreCategoryMeta(category);
  if (core) return core.routingLabel;
  return formatCategoryLabel(category);
}

export function CategoryRoutingRulesPanel() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [draftDeptIds, setDraftDeptIds] = useState<Record<string, string>>({});
  const [draftAutoAssign, setDraftAutoAssign] = useState<Record<string, boolean>>({});
  const [savingCategory, setSavingCategory] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDeptId, setNewCategoryDeptId] = useState('');
  const [newCategoryAutoAssign, setNewCategoryAutoAssign] = useState(true);
  const [pendingDeleteRule, setPendingDeleteRule] = useState<RoutingRuleView | null>(null);

  const { data, isLoading } = useQuery<RoutingRulesResponse>({
    queryKey: ['admin-routing-rules'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/admin/routing-rules');
      if (!res.ok) throw new Error('Failed to load category routing rules');
      return res.json();
    },
  });

  useEffect(() => {
    if (!data?.rules) return;
    const deptMap: Record<string, string> = {};
    const autoMap: Record<string, boolean> = {};
    for (const rule of data.rules) {
      deptMap[rule.category] = rule.departmentId ?? '';
      autoMap[rule.category] = rule.autoAssign;
    }
    setDraftDeptIds(deptMap);
    setDraftAutoAssign(autoMap);
  }, [data]);

  const saveRuleMutation = useMutation({
    mutationFn: async (payload: {
      category: string;
      departmentId: string | null;
      autoAssign: boolean;
    }) => {
      setSavingCategory(payload.category);
      const res = await fetchWithAuth('/api/admin/routing-rules', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to save routing rule');
      }
      return res.json();
    },
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-routing-rules'] });
      queryClient.invalidateQueries({ queryKey: ['issue-categories'] });
      broadcastCategoriesUpdated();
      toast.success(`Saved routing rule for ${getRoutingCategoryDisplay(vars.category)}.`);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to save rule');
    },
    onSettled: () => setSavingCategory(null),
  });

  const applyAllMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/admin/routing-rules/apply', {
        method: 'POST',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to auto-route queue');
      }
      return res.json() as Promise<{ routedCount: number; scannedCount: number }>;
    },
    onSuccess: ({ routedCount }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      if (routedCount > 0) {
        toast.success(`Auto-routed ${routedCount} unassigned ticket(s) to their configured departments.`);
      } else {
        toast.info('No matching unassigned tickets needed routing.');
      }
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async (category: string) => {
      const res = await fetchWithAuth(
        `/api/admin/routing-rules?category=${encodeURIComponent(category)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to remove routing rule');
      }
      return res.json();
    },
    onSuccess: (_res, category) => {
      setPendingDeleteRule(null);
      queryClient.invalidateQueries({ queryKey: ['admin-routing-rules'] });
      queryClient.invalidateQueries({ queryKey: ['issue-categories'] });
      broadcastCategoriesUpdated();
      toast.success(
        CORE_CATEGORIES.some((c) => c.value === category)
          ? `Reset ${getRoutingCategoryDisplay(category)} back to Smart Default.`
          : `Removed custom category rule ${getRoutingCategoryDisplay(category)}.`
      );
    },
    onError: (err: Error) => {
      setPendingDeleteRule(null);
      toast.error(err.message || 'Failed to remove routing rule');
    },
  });

  const handleAddStandaloneCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = toCategoryKey(newCategoryName);
    if (!normalized || normalized.length < 2) {
      toast.error('Enter a category name with at least 2 alphanumeric characters.');
      return;
    }

    await saveRuleMutation.mutateAsync({
      category: normalized,
      departmentId: newCategoryDeptId || null,
      autoAssign: Boolean(newCategoryDeptId && newCategoryAutoAssign),
    });
    setNewCategoryName('');
    setNewCategoryDeptId('');
    setNewCategoryAutoAssign(true);
  };

  if (isLoading) {
    return <TableSkeleton rows={7} columns={4} />;
  }

  const rules = data?.rules ?? [];
  const departments = data?.departments ?? [];

  return (
    <Card className="overflow-hidden py-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-mint)] text-primary dark:bg-primary/15 dark:text-[#7FE0C7]">
            <Route className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-[15px] font-semibold text-foreground">
              Category Auto-Routing Rules
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Automatically route new student reports to the right operational department on arrival, or hold for manual triage.
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={applyAllMutation.isPending}
          onClick={() => applyAllMutation.mutate()}
          className="h-8 gap-1.5 text-[12px]"
        >
          {applyAllMutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-primary" />
          )}
          Apply Rules to Unassigned Backlog
        </Button>
      </div>

      <CardContent className="p-0">
        <form
          onSubmit={handleAddStandaloneCategory}
          className="flex flex-wrap items-end gap-3 border-b border-border bg-secondary/20 px-5 py-3.5"
        >
          <div className="min-w-[180px] flex-1 space-y-1">
            <label
              htmlFor="new-routing-category"
              className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Add Custom Category
            </label>
            <Input
              id="new-routing-category"
              placeholder="e.g. Lab Equipment or HVAC"
              value={newCategoryName}
              maxLength={64}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="h-8 bg-card text-[12.5px]"
            />
          </div>
          <div className="min-w-[200px] space-y-1">
            <label
              htmlFor="new-routing-dept"
              className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Target Department
            </label>
            <select
              id="new-routing-dept"
              value={newCategoryDeptId}
              onChange={(e) => {
                setNewCategoryDeptId(e.target.value);
                if (!e.target.value) setNewCategoryAutoAssign(false);
              }}
              className="h-8 w-full rounded-lg border border-input bg-card px-2.5 text-[12.5px] font-medium text-foreground outline-none focus:border-primary"
            >
              <option value="">Manual Triage (Unassigned)</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>
          <label className="inline-flex h-8 cursor-pointer items-center gap-2 text-[12px] text-muted-foreground">
            <input
              type="checkbox"
              checked={newCategoryAutoAssign && Boolean(newCategoryDeptId)}
              disabled={!newCategoryDeptId}
              onChange={(e) => setNewCategoryAutoAssign(e.target.checked)}
              className="h-4 w-4 rounded border-input accent-primary disabled:opacity-40"
            />
            Auto-route
          </label>
          <Button
            type="submit"
            size="sm"
            disabled={saveRuleMutation.isPending || newCategoryName.trim().length < 2}
            className="h-8 gap-1.5 px-3 text-[12px]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Category
          </Button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-[var(--surface-mint)]/45 text-[11px] font-semibold uppercase tracking-wider text-secondary-foreground">
                <th className="py-2.5 pl-5 pr-3">Issue Category</th>
                <th className="px-3 py-2.5">Target Department</th>
                <th className="px-3 py-2.5">Auto-Assign Mode</th>
                <th className="px-3 py-2.5">Rule Source</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 text-[13px]">
              {rules.map((rule) => {
                const draftDeptId = draftDeptIds[rule.category] ?? '';
                const draftAuto = draftAutoAssign[rule.category] ?? false;
                const isDirty =
                  draftDeptId !== (rule.departmentId ?? '') ||
                  draftAuto !== rule.autoAssign;
                const isSaving = savingCategory === rule.category && saveRuleMutation.isPending;

                return (
                  <tr key={rule.category} className="transition-colors hover:bg-[var(--surface-mint)]/25">
                    <td className="py-3.5 pl-5 pr-3 font-medium text-foreground">
                      <span>{getRoutingCategoryDisplay(rule.category)}</span>
                      <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                        {rule.category}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <select
                        aria-label={`Target department for ${rule.category}`}
                        value={draftDeptId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setDraftDeptIds((prev) => ({ ...prev, [rule.category]: nextId }));
                          if (!nextId) {
                            setDraftAutoAssign((prev) => ({ ...prev, [rule.category]: false }));
                          }
                        }}
                        className="h-8 w-56 rounded-lg border border-input bg-card px-2.5 text-[12.5px] font-medium text-foreground outline-none focus:border-primary"
                      >
                        <option value="">Manual Triage (Unassigned)</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3.5">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px]">
                        <input
                          type="checkbox"
                          checked={draftAuto}
                          disabled={!draftDeptId}
                          onChange={(e) =>
                            setDraftAutoAssign((prev) => ({
                              ...prev,
                              [rule.category]: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded border-input accent-primary disabled:opacity-40"
                        />
                        <span className={draftAuto && draftDeptId ? 'font-medium text-primary dark:text-[#7FE0C7]' : 'text-muted-foreground'}>
                          {draftAuto && draftDeptId ? 'Auto-route enabled' : 'Manual review'}
                        </span>
                      </label>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${
                          rule.isConfigured
                            ? 'border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/70 text-[var(--color-status-open-fg)] dark:border-primary/30 dark:bg-primary/15 dark:text-[#7FE0C7]'
                            : 'border-border bg-secondary text-muted-foreground'
                        }`}
                      >
                        {rule.isConfigured ? 'Custom Rule' : 'Smart Default'}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          disabled={(!isDirty && rule.isConfigured) || isSaving}
                          onClick={() =>
                            saveRuleMutation.mutate({
                              category: rule.category,
                              departmentId: draftDeptId || null,
                              autoAssign: Boolean(draftDeptId && draftAuto),
                            })
                          }
                          className="h-8 gap-1 px-3 text-[12px]"
                        >
                          {isSaving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Save
                        </Button>
                        {rule.isConfigured && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={deleteRuleMutation.isPending}
                            onClick={() => setPendingDeleteRule(rule)}
                            aria-label={
                              CORE_CATEGORIES.some((c) => c.value === rule.category)
                                ? `Reset ${rule.category} rule`
                                : `Remove ${rule.category} category rule`
                            }
                            title={
                              CORE_CATEGORIES.some((c) => c.value === rule.category)
                                ? 'Reset to Smart Default'
                                : 'Remove custom category rule'
                            }
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                          >
                            {CORE_CATEGORIES.some((c) => c.value === rule.category) ? (
                              <RotateCcw className="h-3.5 w-3.5" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>

      <ConfirmDialog
        open={Boolean(pendingDeleteRule)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteRule(null);
        }}
        title={
          pendingDeleteRule && CORE_CATEGORIES.some((c) => c.value === pendingDeleteRule.category)
            ? `Reset ${getRoutingCategoryDisplay(pendingDeleteRule.category)} routing?`
            : `Remove custom category "${pendingDeleteRule ? getRoutingCategoryDisplay(pendingDeleteRule.category) : ''}"?`
        }
        description="Existing issues are untouched. Removing this custom rule resets core categories back to default department heuristics or removes standalone categories from future triage routing."
        confirmLabel="Confirm"
        variant="destructive"
        isPending={deleteRuleMutation.isPending}
        onConfirm={() => {
          if (pendingDeleteRule) {
            deleteRuleMutation.mutate(pendingDeleteRule.category);
          }
        }}
      />
    </Card>
  );
}
