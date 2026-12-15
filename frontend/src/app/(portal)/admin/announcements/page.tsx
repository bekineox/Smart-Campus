'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  AlertOctagon,
  Clock,
  Info,
  Loader2,
  Megaphone,
  Pencil,
  Pin,
  PinOff,
  PowerOff,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { fetchWithAuth } from '@/lib/api';
import { cn, formatRelativeTime } from '@/lib/utils';
import type { AdvisoryAudience, AdvisorySeverity } from '@/shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
} from '@/components/layout/page-header';
import { useToast } from '@/components/providers/toast-provider';
import {
  ADVISORY_AUDIENCE_OPTIONS,
  ADVISORY_SEVERITY_OPTIONS,
  formatAudienceLabel,
} from '@/features/notifications/utils/advisory-targeting';

interface DepartmentOption {
  id: string;
  name: string;
  isOperational: boolean;
}

interface CampusAdvisoryRecord {
  id: string;
  title: string;
  message: string;
  audience: AdvisoryAudience;
  severity: AdvisorySeverity;
  departmentId?: string | null;
  department?: { id: string; name: string } | null;
  pinBanner: boolean;
  expiresAt?: string | null;
  isActive: boolean;
  recipientCount: number;
  createdAt: string;
  createdBy?: { id: string; name?: string | null; email?: string } | null;
}

const SEVERITY_BADGE_MAP: Record<AdvisorySeverity, string> = {
  INFO: 'border-[var(--color-status-verification-fg)]/20 bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)] dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-[#7FE0C7]',
  MAINTENANCE: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  EMERGENCY: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
};

function toLocalDateTimeInputValue(hoursFromNow: number, baseMs: number = Date.now()): string {
  const target = new Date(baseMs + hoursFromNow * 60 * 60 * 1000);
  const offsetMs = target.getTimezoneOffset() * 60_000;
  return new Date(target.getTime() - offsetMs).toISOString().slice(0, 16);
}

function isoToLocalDateTimeInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return '';
  const offsetMs = target.getTimezoneOffset() * 60_000;
  return new Date(target.getTime() - offsetMs).toISOString().slice(0, 16);
}

function isBannerCurrentlyLive(advisory: CampusAdvisoryRecord): boolean {
  if (!advisory.isActive || !advisory.pinBanner) return false;
  if (!advisory.expiresAt) return true;
  return new Date(advisory.expiresAt).getTime() > Date.now();
}

export default function AnnouncementsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<AdvisoryAudience>('ALL');
  const [severity, setSeverity] = useState<AdvisorySeverity>('INFO');
  const [departmentId, setDepartmentId] = useState('');
  const [pinBanner, setPinBanner] = useState(false);
  const [expiresAtLocal, setExpiresAtLocal] = useState('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [editingAdvisoryId, setEditingAdvisoryId] = useState<string | null>(null);
  const [editPinBanner, setEditPinBanner] = useState(false);
  const [editExpiresAtLocal, setEditExpiresAtLocal] = useState('');
  const [pendingDeleteAdvisory, setPendingDeleteAdvisory] = useState<CampusAdvisoryRecord | null>(
    null
  );
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  const { data: departments = [] } = useQuery<DepartmentOption[]>({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments');
      if (!res.ok) throw new Error('Failed to load departments');
      return res.json();
    },
  });

  const operationalDepartments = useMemo(
    () => departments.filter((dept) => dept.isOperational !== false),
    [departments]
  );

  const { data: advisoriesData, isLoading: isLogsLoading } = useQuery<{
    advisories: CampusAdvisoryRecord[];
    totalCount?: number;
    page?: number;
    totalPages?: number;
  }>({
    queryKey: ['admin-advisories', currentPage],
    queryFn: async () => {
      const res = await fetchWithAuth(`/api/advisories?scope=all&page=${currentPage}&limit=${PAGE_SIZE}`);
      if (!res.ok) throw new Error('Failed to fetch campus advisories');
      return res.json();
    },
    placeholderData: keepPreviousData,
  });

  const advisories = advisoriesData?.advisories ?? [];
  const totalAdvisories = advisoriesData?.totalCount ?? advisories.length;
  const totalAdvisoryPages =
    advisoriesData?.totalPages ?? Math.max(1, Math.ceil(totalAdvisories / PAGE_SIZE));

  const dispatchMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: title.trim() || undefined,
        message: message.trim(),
        audience,
        severity,
        departmentId: audience === 'DEPARTMENT' ? departmentId || null : null,
        pinBanner,
        expiresAt:
          pinBanner && expiresAtLocal ? new Date(expiresAtLocal).toISOString() : null,
      };

      const res = await fetchWithAuth('/api/advisories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const firstFieldError = Array.isArray(err?.errors)
          ? (err.errors[0]?.message as string | undefined)
          : undefined;
        throw new Error(firstFieldError || err.message || 'Failed to dispatch advisory');
      }
      return res.json();
    },
    onSuccess: (data) => {
      setTitle('');
      setMessage('');
      setPinBanner(false);
      setExpiresAtLocal('');
      queryClient.invalidateQueries({ queryKey: ['admin-advisories'] });
      queryClient.invalidateQueries({ queryKey: ['active-advisories'] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      toast.success(
        `Advisory delivered to ${data.count ?? 0} targeted recipient(s)${
          data.advisory?.pinBanner ? ' and pinned as an active portal banner.' : '.'
        }`
      );
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error dispatching advisory');
    },
  });

  const updateAdvisoryMutation = useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: { isActive?: boolean; pinBanner?: boolean; expiresAt?: string | null };
    }) => {
      const res = await fetchWithAuth(`/api/advisories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update advisory');
      }
      return res.json();
    },
    onSuccess: () => {
      setEditingAdvisoryId(null);
      queryClient.invalidateQueries({ queryKey: ['admin-advisories'] });
      queryClient.invalidateQueries({ queryKey: ['active-advisories'] });
      toast.success('Advisory banner settings updated.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to update advisory');
    },
  });

  const deleteAdvisoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetchWithAuth(`/api/advisories/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to remove advisory');
      }
      return res.json();
    },
    onSuccess: () => {
      setPendingDeleteAdvisory(null);
      queryClient.invalidateQueries({ queryKey: ['admin-advisories'] });
      queryClient.invalidateQueries({ queryKey: ['active-advisories'] });
      toast.success('Advisory deleted.');
    },
    onError: (err: Error) => {
      setPendingDeleteAdvisory(null);
      toast.error(err.message || 'Failed to delete advisory');
    },
  });

  const selectedAudienceMeta = ADVISORY_AUDIENCE_OPTIONS.find((a) => a.value === audience);
  const titleError =
    title.trim().length > 0 && title.trim().length < 3
      ? 'Title must be at least 3 characters (or leave blank to auto-generate).'
      : null;

  const expiryError = (() => {
    if (!pinBanner || !expiresAtLocal) return null;
    const parsedTime = new Date(expiresAtLocal).getTime();
    if (Number.isNaN(parsedTime) || parsedTime <= nowMs) {
      return 'Banner expiry must be in the future. Choose a future time, use +2h/+6h/+24h, or click Clear.';
    }
    return null;
  })();

  const minExpiryLocal = useMemo(() => toLocalDateTimeInputValue(0, nowMs), [nowMs]);

  const canSubmit =
    !dispatchMutation.isPending &&
    message.trim().length >= 5 &&
    !titleError &&
    !expiryError &&
    (audience !== 'DEPARTMENT' || Boolean(departmentId));

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    dispatchMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Campus Communication
            </p>
            <PageHeaderHeading className="mt-1">
              Targeted Advisories &amp; Outage Banners
            </PageHeaderHeading>
            <PageHeaderDescription>
              Target notifications by audience or department, and pin live outage or planned maintenance banners across portals.
            </PageHeaderDescription>
          </div>
        </PageHeader>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Column - Compose Targeted Advisory */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Compose Campus Advisory
                </CardTitle>
                <CardDescription>
                  Deliver live notifications to targeted roles or pin an active notice above Student &amp; Staff dashboards to prevent duplicate reports.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleDispatch} className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="advisory-audience" className="text-xs font-semibold text-muted-foreground">
                        Target Audience
                      </Label>
                      <select
                        id="advisory-audience"
                        value={audience}
                        onChange={(e) => setAudience(e.target.value as AdvisoryAudience)}
                        className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {ADVISORY_AUDIENCE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      {selectedAudienceMeta && (
                        <p className="text-[11px] text-muted-foreground">
                          {selectedAudienceMeta.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-muted-foreground">
                        Severity Level
                      </Label>
                      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Advisory severity">
                        {ADVISORY_SEVERITY_OPTIONS.map((opt) => {
                          const active = severity === opt.value;
                          const Icon =
                            opt.value === 'EMERGENCY'
                              ? AlertOctagon
                              : opt.value === 'MAINTENANCE'
                              ? Wrench
                              : Info;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setSeverity(opt.value)}
                              className={cn(
                                'flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold transition-colors',
                                active
                                  ? opt.value === 'EMERGENCY'
                                    ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                                    : opt.value === 'MAINTENANCE'
                                    ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                    : 'border-primary bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)] dark:border-teal-400 dark:bg-teal-500/15 dark:text-[#7FE0C7]'
                                  : 'border-border bg-card text-muted-foreground hover:bg-[var(--surface-mint)]/45 hover:text-foreground'
                              )}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              <span className="truncate">{opt.value === 'INFO' ? 'Info' : opt.value === 'MAINTENANCE' ? 'Maint.' : 'Outage'}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {audience === 'DEPARTMENT' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="advisory-department" className="text-xs font-semibold text-muted-foreground">
                        Target Operational Department
                      </Label>
                      <select
                        id="advisory-department"
                        value={departmentId}
                        onChange={(e) => setDepartmentId(e.target.value)}
                        required
                        className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="">Select department...</option>
                        {operationalDepartments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="advisory-title" className="text-xs font-semibold text-muted-foreground">
                      Advisory Title (optional — defaults by severity)
                    </Label>
                    <Input
                      id="advisory-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Main Library AC Shutdown Until 17:00"
                      maxLength={120}
                    />
                    {titleError && (
                      <p role="alert" className="text-[11.5px] font-medium text-destructive">
                        {titleError}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="announcement" className="text-xs font-semibold text-muted-foreground">
                      Message
                    </Label>
                    <Textarea
                      id="announcement"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="e.g., Scheduled chiller maintenance on 3rd floor until 17:00. Please avoid submitting duplicate HVAC tickets during this window."
                      className="min-h-[120px] text-sm"
                      minLength={5}
                      maxLength={500}
                      required
                    />
                    <p className="text-right text-[11px] tabular-nums text-muted-foreground">
                      {message.length}/500 characters
                    </p>
                  </div>

                  {/* Pinned Banner Settings */}
                  <div className="space-y-3 rounded-xl border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/35 p-4">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={pinBanner}
                        onChange={(e) => setPinBanner(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                      />
                      <div className="space-y-0.5">
                        <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <Pin className="h-3.5 w-3.5 text-primary" />
                          Pin as persistent portal banner
                        </span>
                        <p className="text-xs text-muted-foreground">
                          Keeps this advisory visible at the top of targeted portals and the Issue Reporting page until dismissed, unpinned, or expired.
                        </p>
                      </div>
                    </label>

                    {pinBanner && (
                      <div className="space-y-2 border-t border-border/60 pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Label htmlFor="advisory-expiry" className="text-xs font-semibold text-muted-foreground">
                            Banner Expiry (optional)
                          </Label>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { label: '+2h', hours: 2 },
                              { label: '+6h', hours: 6 },
                              { label: '+24h', hours: 24 },
                            ].map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                  const nextNow = Date.now();
                                  setNowMs(nextNow);
                                  setExpiresAtLocal(toLocalDateTimeInputValue(preset.hours, nextNow));
                                }}
                                className="rounded border border-border bg-card px-2 py-0.5 text-[11px] font-medium hover:bg-accent/60"
                              >
                                {preset.label}
                              </button>
                            ))}
                            {expiresAtLocal && (
                              <button
                                type="button"
                                onClick={() => setExpiresAtLocal('')}
                                className="rounded border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>
                        <Input
                          id="advisory-expiry"
                          type="datetime-local"
                          min={minExpiryLocal}
                          value={expiresAtLocal}
                          onChange={(e) => {
                            setNowMs(Date.now());
                            setExpiresAtLocal(e.target.value);
                          }}
                          className={cn('h-9 text-xs', expiryError && 'border-destructive focus-visible:ring-destructive')}
                        />
                        {expiryError && (
                          <p role="alert" className="text-[11.5px] font-medium text-destructive">
                            {expiryError}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <Button
                    type="submit"
                    disabled={!canSubmit}
                    className="flex h-10 w-full items-center justify-center gap-2 text-sm font-semibold"
                  >
                    {dispatchMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Megaphone className="h-4 w-4" />
                    )}
                    {pinBanner ? 'Dispatch & Pin Advisory' : 'Dispatch Targeted Advisory'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Live Banners & Advisory History */}
          <div>
            <Card className="h-full py-0">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-[15px] font-semibold text-foreground">
                  Advisories &amp; Live Banners
                </h2>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  Manage active outage banners and review audience targeting history
                </p>
              </div>
              <CardContent className="p-0">
                {isLogsLoading ? (
                  <div className="divide-y divide-border/60">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="space-y-2 p-4">
                        <div className="h-3.5 w-2/3 animate-pulse rounded bg-secondary" />
                        <div className="h-3 w-1/3 animate-pulse rounded bg-secondary" />
                      </div>
                    ))}
                  </div>
                ) : advisories.length === 0 ? (
                  <p className="px-5 py-12 text-center text-[12.5px] text-muted-foreground">
                    No targeted advisories dispatched yet.
                  </p>
                ) : (
                  <div className="max-h-[600px] divide-y divide-border/60 overflow-y-auto">
                    {advisories.map((item) => {
                      const liveBanner = isBannerCurrentlyLive(item);

                      return (
                        <div key={item.id} className="space-y-2 px-5 py-4">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant="outline"
                                className={cn('text-[10px]', SEVERITY_BADGE_MAP[item.severity])}
                              >
                                {item.severity}
                              </Badge>
                              <Badge variant="outline" className="text-[10px]">
                                {formatAudienceLabel(item.audience, item.department?.name)}
                              </Badge>
                              {liveBanner && (
                                <Badge className="bg-primary text-[10px] text-primary-foreground">
                                  Live Banner
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              {item.pinBanner && (
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="ghost"
                                  title={item.isActive ? 'Turn off banner' : 'Re-activate banner'}
                                  disabled={updateAdvisoryMutation.isPending}
                                  onClick={() =>
                                    updateAdvisoryMutation.mutate({
                                      id: item.id,
                                      updates: { isActive: !item.isActive },
                                    })
                                  }
                                  className="h-7 gap-1 px-2 text-[11px]"
                                >
                                  {item.isActive ? (
                                    <>
                                      <PinOff className="h-3 w-3" />
                                      End
                                    </>
                                  ) : (
                                    <>
                                      <PowerOff className="h-3 w-3" />
                                      Ended
                                    </>
                                  )}
                                </Button>
                              )}
                              <Button
                                type="button"
                                size="xs"
                                variant="ghost"
                                title="Edit banner pin & expiry"
                                aria-label={`Edit ${item.title}`}
                                onClick={() => {
                                  if (editingAdvisoryId === item.id) {
                                    setEditingAdvisoryId(null);
                                  } else {
                                    setEditingAdvisoryId(item.id);
                                    setEditPinBanner(item.pinBanner);
                                    setEditExpiresAtLocal(isoToLocalDateTimeInputValue(item.expiresAt));
                                  }
                                }}
                                className="h-7 px-1.5 text-muted-foreground hover:text-foreground"
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant="ghost"
                                title="Delete advisory"
                                aria-label={`Delete ${item.title}`}
                                disabled={deleteAdvisoryMutation.isPending}
                                onClick={() => setPendingDeleteAdvisory(item)}
                                className="h-7 px-1.5 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>

                          <div>
                            <p className="text-[13px] font-semibold text-foreground">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
                              {item.message}
                            </p>
                          </div>

                          {editingAdvisoryId === item.id && (
                            <div className="space-y-2.5 rounded-lg border border-border bg-secondary/25 p-3">
                              <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-foreground">
                                <input
                                  type="checkbox"
                                  checked={editPinBanner}
                                  onChange={(e) => setEditPinBanner(e.target.checked)}
                                  className="h-3.5 w-3.5 rounded border-input accent-primary"
                                />
                                <span>Pin as persistent portal banner</span>
                              </label>
                              {editPinBanner && (
                                <div className="space-y-1.5">
                                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <span className="text-[11px] font-medium text-muted-foreground">
                                      Expiry (optional)
                                    </span>
                                    <div className="flex gap-1">
                                      {[
                                        { label: '+2h', hours: 2 },
                                        { label: '+6h', hours: 6 },
                                        { label: '+24h', hours: 24 },
                                      ].map((preset) => (
                                        <button
                                          key={preset.label}
                                          type="button"
                                          onClick={() =>
                                            setEditExpiresAtLocal(
                                              toLocalDateTimeInputValue(preset.hours)
                                            )
                                          }
                                          className="rounded border border-border bg-card px-1.5 py-0.5 text-[10.5px] font-medium hover:bg-accent/60"
                                        >
                                          {preset.label}
                                        </button>
                                      ))}
                                      {editExpiresAtLocal && (
                                        <button
                                          type="button"
                                          onClick={() => setEditExpiresAtLocal('')}
                                          className="rounded border border-border bg-card px-1.5 py-0.5 text-[10.5px] text-muted-foreground hover:text-foreground"
                                        >
                                          Clear
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  <Input
                                    type="datetime-local"
                                    aria-label={`Expiry for ${item.title}`}
                                    value={editExpiresAtLocal}
                                    onChange={(e) => setEditExpiresAtLocal(e.target.value)}
                                    className="h-8 text-[11.5px]"
                                  />
                                </div>
                              )}
                              <div className="flex justify-end gap-1.5">
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="ghost"
                                  onClick={() => setEditingAdvisoryId(null)}
                                  className="h-7 px-2 text-[11px]"
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="button"
                                  size="xs"
                                  disabled={updateAdvisoryMutation.isPending}
                                  onClick={() =>
                                    updateAdvisoryMutation.mutate({
                                      id: item.id,
                                      updates: {
                                        pinBanner: editPinBanner,
                                        expiresAt:
                                          editPinBanner && editExpiresAtLocal
                                            ? new Date(editExpiresAtLocal).toISOString()
                                            : null,
                                      },
                                    })
                                  }
                                  className="h-7 px-2.5 text-[11px]"
                                >
                                  Save Banner
                                </Button>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {formatRelativeTime(item.createdAt)}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Users className="h-3 w-3" aria-hidden="true" />
                              {item.recipientCount} recipients
                            </span>
                            {item.expiresAt && (
                              <span>
                                Expires {new Date(item.expiresAt).toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
            <PaginationBar
              page={advisoriesData?.page ?? currentPage}
              totalPages={Math.max(1, totalAdvisoryPages)}
              totalItems={totalAdvisories}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      </PageContainer>

      <ConfirmDialog
        open={Boolean(pendingDeleteAdvisory)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteAdvisory(null);
        }}
        title="Delete Advisory?"
        description={
          pendingDeleteAdvisory
            ? `Are you sure you want to delete "${pendingDeleteAdvisory.title}"? Pinned banners will be removed immediately.`
            : ''
        }
        confirmLabel="Delete Advisory"
        variant="destructive"
        isPending={deleteAdvisoryMutation.isPending}
        onConfirm={() => {
          if (pendingDeleteAdvisory) {
            deleteAdvisoryMutation.mutate(pendingDeleteAdvisory.id);
          }
        }}
      />
    </div>
  );
}
