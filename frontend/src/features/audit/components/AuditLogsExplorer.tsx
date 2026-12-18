'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import {
  Activity,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { downloadCsv, getCsvDateStamp, type CsvCell } from '@/lib/csv';
import { formatRelativeTime } from '@/lib/utils';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata?: {
    title?: string;
    name?: string;
    changedFields?: string[];
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
    [key: string]: unknown;
  } | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
  actor?: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
}

export interface AuditActorFacet {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuditLogsPagedResponse {
  logs: AuditLogEntry[];
  totalCount: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  facets: {
    actions: string[];
    targetTypes: string[];
    actors?: AuditActorFacet[];
  };
}

function formatActionLabel(action: string): string {
  return action
    .replaceAll('.', ' · ')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatFieldLabel(key: string): string {
  switch (key) {
    case 'assignedDepartmentId':
      return 'Department ID';
    case 'assignedStaffId':
      return 'Lead Technician ID';
    case 'helperStaffIds':
      return 'Assisting Crew IDs';
    case 'isManager':
      return 'Manager Flag';
    case 'intervalDays':
      return 'Cadence (Days)';
    default:
      return key
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/^./, (c) => c.toUpperCase());
  }
}

function formatDiffValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(', ') : 'None (0)';
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function getActionBadgeStyle(action: string): string {
  if (action.includes('delete') || action.includes('dismiss')) {
    return 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300';
  }
  if (action.includes('user') || action.includes('dispatch_profile')) {
    return 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300';
  }
  if (action.includes('preventive')) {
    return 'border-[var(--color-status-resolved-border)] bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]';
  }
  return 'border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] text-[var(--accent-signal-foreground)]';
}

export function getTargetHref(targetType: string, targetId: string | null): string | null {
  switch (targetType) {
    case 'Issue':
      return targetId ? `/admin/issues/${targetId}` : '/admin/issues';
    case 'Department':
      return targetId ? `/admin/departments/${targetId}` : '/admin/departments';
    case 'PreventiveSchedule':
      return '/admin/preventive';
    case 'User':
      return targetId ? `/admin/users?search=${encodeURIComponent(targetId)}` : '/admin/users';
    case 'CampusAdvisory':
    case 'Announcement':
      return '/admin/announcements';
    case 'CategoryRoutingRule':
      return '/admin/assignments?tab=rules';
    case 'SlaPolicy':
      return '/admin/assignments?tab=sla-policy';
    case 'CampusAsset':
      return targetId
        ? `/admin/qr-stickers?assetId=${encodeURIComponent(targetId)}`
        : '/admin/qr-stickers';
    case 'SystemConfig':
      return '/admin/profile';
    default:
      return null;
  }
}

export function buildAuditDiffRows(metadata: AuditLogEntry['metadata']) {
  if (!metadata) return [];
  const before = metadata.before ?? {};
  const after = metadata.after ?? {};
  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));

  return keys.map((key) => {
    const beforeStr = formatDiffValue(before[key]);
    const afterStr = formatDiffValue(after[key]);
    return {
      key,
      label: formatFieldLabel(key),
      before: beforeStr,
      after: afterStr,
      changed: beforeStr !== afterStr,
    };
  });
}

const AUDIT_PAGE_SIZE = 50;

export function AuditLogsExplorer() {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [targetTypeFilter, setTargetTypeFilter] = useState('');
  const [actorIdFilter, setActorIdFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, actionFilter, targetTypeFilter, actorIdFilter, fromDate, toDate]);

  const filterParamsObject = useMemo(() => {
    const obj: Record<string, string> = {};
    if (search.trim()) obj.search = search.trim();
    if (actionFilter) obj.action = actionFilter;
    if (targetTypeFilter) obj.targetType = targetTypeFilter;
    if (actorIdFilter) obj.actorId = actorIdFilter;
    if (fromDate) obj.from = fromDate;
    if (toDate) obj.to = toDate;
    return obj;
  }, [search, actionFilter, targetTypeFilter, actorIdFilter, fromDate, toDate]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams({
      format: 'paged',
      page: String(currentPage),
      limit: String(AUDIT_PAGE_SIZE),
      ...filterParamsObject,
    });
    return params.toString();
  }, [currentPage, filterParamsObject]);

  const { data, isLoading, isError, error, refetch } = useQuery<AuditLogsPagedResponse>({
    queryKey: ['admin-audit-logs', queryString],
    queryFn: async () => {
      const res = await fetchWithAuth(`/api/audit-logs?${queryString}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to load audit logs');
      }
      return res.json();
    },
    placeholderData: keepPreviousData,
  });

  const logs = useMemo(() => data?.logs ?? [], [data?.logs]);
  const totalCount = data?.totalCount ?? 0;
  const page = data?.page ?? currentPage;
  const limit = data?.limit ?? AUDIT_PAGE_SIZE;
  const totalPages = data?.totalPages ?? (totalCount > 0 ? Math.ceil(totalCount / limit) : 1);
  const actions = data?.facets.actions ?? [];
  const targetTypes = data?.facets.targetTypes ?? [];
  const actors = useMemo(() => {
    const map = new Map<string, AuditActorFacet>();
    for (const actor of data?.facets.actors ?? []) {
      map.set(actor.id, actor);
    }
    for (const entry of logs) {
      if (entry.actor && !map.has(entry.actor.id)) {
        map.set(entry.actor.id, entry.actor);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [data?.facets.actors, logs]);

  const hasFilters = Boolean(
    search || actionFilter || targetTypeFilter || actorIdFilter || fromDate || toDate
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleResetFilters = () => {
    setSearch('');
    setActionFilter('');
    setTargetTypeFilter('');
    setActorIdFilter('');
    setFromDate('');
    setToDate('');
    setCurrentPage(1);
    setExportNotice(null);
  };

  const handleExportCsv = async () => {
    if (totalCount === 0 || logs.length === 0 || isExporting) {
      setExportNotice('No audit log records match the current filters. CSV export skipped.');
      return;
    }

    setIsExporting(true);
    try {
      let exportRecords: AuditLogEntry[] = logs;

      if (totalCount > logs.length) {
        const batchLimit = 250;
        const firstParams = new URLSearchParams({
          format: 'paged',
          page: '1',
          limit: String(batchLimit),
          ...filterParamsObject,
        });
        const firstRes = await fetchWithAuth(`/api/audit-logs?${firstParams.toString()}`);
        if (!firstRes.ok) {
          throw new Error('Failed to fetch full audit log dataset for export');
        }
        const firstPayload = (await firstRes.json()) as AuditLogsPagedResponse;
        const collected: AuditLogEntry[] = [...(firstPayload.logs ?? [])];
        const pagesToFetch =
          firstPayload.totalPages ??
          Math.max(1, Math.ceil((firstPayload.totalCount ?? collected.length) / batchLimit));

        for (let p = 2; p <= pagesToFetch; p += 1) {
          const nextParams = new URLSearchParams({
            format: 'paged',
            page: String(p),
            limit: String(batchLimit),
            ...filterParamsObject,
          });
          const nextRes = await fetchWithAuth(`/api/audit-logs?${nextParams.toString()}`);
          if (!nextRes.ok) {
            throw new Error('Failed to fetch remaining audit log pages for export');
          }
          const nextPayload = (await nextRes.json()) as AuditLogsPagedResponse;
          collected.push(...(nextPayload.logs ?? []));
        }
        exportRecords = collected;
      }

      const headers = [
        'Timestamp',
        'Action',
        'Actor Name',
        'Actor Email',
        'Actor Role',
        'Target Type',
        'Target ID',
        'Subject',
        'Before',
        'After',
        'IP Address',
      ];

      const rows: CsvCell[][] = exportRecords.map((entry) => [
        entry.createdAt,
        entry.action,
        entry.actor?.name ?? 'System',
        entry.actor?.email ?? '',
        entry.actor?.role ?? 'SYSTEM',
        entry.targetType,
        entry.targetId ?? '',
        entry.metadata?.title ?? entry.metadata?.name ?? '',
        entry.metadata?.before ? JSON.stringify(entry.metadata.before) : '',
        entry.metadata?.after ? JSON.stringify(entry.metadata.after) : '',
        entry.ipAddress ?? '',
      ]);

      const downloaded = downloadCsv(`audit-logs-${getCsvDateStamp()}.csv`, headers, rows);
      if (!downloaded) {
        setExportNotice('No audit log records to export.');
      } else {
        setExportNotice(null);
      }
    } catch (err) {
      setExportNotice(err instanceof Error ? err.message : 'Failed to export audit logs');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <PageTopbar
        title="Audit Log Explorer"
        subtitle="System governance, security events, and change history"
      />
      <PageContainer>
        <PageHeader>
          <div>
            <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[var(--accent-signal-foreground)]">
              Compliance &amp; Governance
            </p>
            <PageHeaderHeading className="mt-1">Audit Log Explorer</PageHeaderHeading>
            <PageHeaderDescription>
              Inspect administrative actions, user permission changes, technician dispatches, and before/after snapshots across campus.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading || logs.length === 0 || isExporting}
              onClick={() => void handleExportCsv()}
              className="gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              {isExporting ? 'Exporting...' : 'Export Compliance CSV'}
            </Button>
          </PageHeaderActions>
        </PageHeader>

        {exportNotice && (
          <div
            role="status"
            className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-[13px] font-medium text-amber-800 dark:text-amber-300"
          >
            {exportNotice}
          </div>
        )}

        {/* Filters */}
        <Card className="py-0">
          <CardContent className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:grid-cols-7">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search audit logs"
                placeholder="Search actor, target ID, or action..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-8 text-[13px]"
              />
            </div>

            <select
              aria-label="Filter by action"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary"
            >
              <option value="">All Actions</option>
              {actions.map((act) => (
                <option key={act} value={act}>
                  {formatActionLabel(act)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by target type"
              value={targetTypeFilter}
              onChange={(e) => setTargetTypeFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary"
            >
              <option value="">All Targets</option>
              {targetTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by actor"
              value={actorIdFilter}
              onChange={(e) => setActorIdFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus:border-primary"
            >
              <option value="">All Actors</option>
              {actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.name} ({actor.role})
                </option>
              ))}
            </select>

            <Input
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 text-[13px]"
            />

            <div className="flex items-center gap-2">
              <Input
                type="date"
                aria-label="To date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 flex-1 text-[13px]"
              />
              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  title="Reset filters"
                  className="h-9 px-2.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between text-[12px] text-muted-foreground">
          <span>
            Showing <strong className="text-foreground tabular-nums">{logs.length}</strong> of{' '}
            <strong className="text-foreground tabular-nums">{totalCount}</strong> matching audit event
            {totalCount === 1 ? '' : 's'}
          </span>
        </div>

        {isError ? (
          <Card className="border-destructive/30 bg-destructive/5 py-6 text-center">
            <CardContent className="text-[13px] font-medium text-destructive">
              {error instanceof Error ? error.message : 'Unable to fetch audit logs.'}
            </CardContent>
          </Card>
        ) : isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No audit events match your filters"
            description="Adjust your search query, action filter, or date window — or perform an action to generate new entries."
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  Clear Filters
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => void refetch()}>
                  Refresh Logs
                </Button>
              )
            }
          />
        ) : (
          <>
            <Card className="overflow-hidden py-0">
            <CardContent className="divide-y divide-border/70 p-0">
              {logs.map((entry) => {
                const isExpanded = expandedIds.has(entry.id);
                const diffRows = buildAuditDiffRows(entry.metadata);
                const hasDetails = Boolean(entry.metadata && Object.keys(entry.metadata).length > 0);
                const targetHref = getTargetHref(entry.targetType, entry.targetId);
                const subjectLabel = entry.metadata?.title ?? entry.metadata?.name;

                return (
                  <div key={entry.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                    <div className="flex flex-col gap-3 px-5 py-3.5 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[12px] font-semibold ${getActionBadgeStyle(entry.action)}`}
                          >
                            <Activity className="h-3 w-3" />
                            {formatActionLabel(entry.action)}
                          </span>
                          <span className="rounded bg-secondary px-1.5 py-0.5 text-[12px] font-medium text-foreground">
                            {entry.targetType}
                          </span>
                          {subjectLabel && (
                            <span className="max-w-[280px] truncate text-[13px] font-semibold text-foreground">
                              {String(subjectLabel)}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-muted-foreground">
                          <span>
                            Actor:{' '}
                            <strong className="text-foreground/90">
                              {entry.actor?.name ?? 'System'}
                            </strong>{' '}
                            ({entry.actor?.role ?? 'SYSTEM'})
                          </span>
                          {entry.targetId && (
                            <span className="font-mono text-[12px]">
                              ID: {entry.targetId.slice(0, 8)}...
                            </span>
                          )}
                          {entry.ipAddress && entry.ipAddress !== 'unknown' && (
                            <span className="font-mono text-[12px]">IP: {entry.ipAddress}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          title={new Date(entry.createdAt).toLocaleString()}
                          className="text-[12px] tabular-nums text-muted-foreground"
                        >
                          {formatRelativeTime(entry.createdAt)}
                        </span>

                        {targetHref && (
                          <Link
                            href={targetHref}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-card px-2 text-[12px] font-medium text-foreground hover:border-primary/40 hover:text-primary"
                          >
                            Open
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}

                        {hasDetails && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => toggleExpand(entry.id)}
                            aria-expanded={isExpanded}
                            className="h-7 gap-1 px-2 text-[12px]"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-3 w-3" />
                            ) : (
                              <ChevronRight className="h-3 w-3" />
                            )}
                            Inspect Diff
                          </Button>
                        )}
                      </div>
                    </div>

                    {isExpanded && hasDetails && (
                      <div className="border-t border-border/60 bg-secondary/25 px-5 py-3.5 text-[12px] space-y-3">
                        {diffRows.length > 0 ? (
                          <div className="overflow-x-auto rounded-md border border-border bg-card">
                            <table className="w-full border-collapse text-left text-[12px]">
                              <thead>
                                <tr className="border-b border-border bg-muted/40 font-mono text-[12px] font-medium uppercase tracking-wider text-muted-foreground">
                                  <th className="px-3 py-2">Field</th>
                                  <th className="px-3 py-2">Before</th>
                                  <th className="px-3 py-2">After</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {diffRows.map((row) => (
                                  <tr
                                    key={row.key}
                                    className={row.changed ? 'bg-[var(--accent-signal-soft)]/50' : undefined}
                                  >
                                    <td className="px-3 py-2 font-medium text-foreground">
                                      {row.label}
                                    </td>
                                    <td className="px-3 py-2 font-mono text-[12px] text-muted-foreground">
                                      {row.before}
                                    </td>
                                    <td
                                      className={`px-3 py-2 font-mono text-[12px] ${
                                        row.changed
                                          ? 'font-semibold text-[var(--accent-signal-foreground)]'
                                          : 'text-foreground'
                                      }`}
                                    >
                                      {row.after}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <pre className="overflow-x-auto rounded-md border border-border bg-card p-3 font-mono text-[12px] text-foreground">
                            {JSON.stringify(entry.metadata, null, 2)}
                          </pre>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground">
                          <span>Exact timestamp: {new Date(entry.createdAt).toLocaleString()}</span>
                          {entry.userAgent && (
                            <span className="max-w-md truncate">Agent: {entry.userAgent}</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
          <PaginationBar
            page={page}
            totalPages={Math.max(1, totalPages)}
            totalItems={totalCount}
            pageSize={limit}
            onPageChange={setCurrentPage}
          />
        </>
        )}
      </PageContainer>
    </div>
  );
}
