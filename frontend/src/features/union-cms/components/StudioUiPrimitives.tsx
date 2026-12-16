'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CalendarClock,
  Check,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Maximize2,
  Megaphone,
  Minimize2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  STUDIO_REFRESH_INTERVALS,
  type StudioAutoRefreshState,
  type StudioRefreshIntervalMs,
} from '@/features/union-cms/hooks/use-studio-auto-refresh';
import { cn } from '@/lib/utils';

const STUDIO_NAV_LINKS: ReadonlyArray<{
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}> = [
  { href: '/union-studio', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/union-studio/pages', label: 'Pages & Photos', icon: FileText },
  { href: '/union-studio/news', label: 'Newsroom', icon: Megaphone },
  { href: '/union-studio/activities', label: 'Activities', icon: CalendarClock },
  { href: '/union-studio/clubs', label: 'Clubs', icon: Users },
  { href: '/union-studio/leadership', label: 'Leadership', icon: ShieldCheck },
  { href: '/union-studio/opportunities', label: 'Scholarships', icon: GraduationCap },
];

function formatSyncTime(timestamp: number | null): string | null {
  if (!timestamp) return null;
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return null;
  }
}

export function StudioAutoRefreshControl({
  autoRefresh,
  className,
}: {
  autoRefresh: StudioAutoRefreshState;
  className?: string;
}) {
  const syncedLabel = formatSyncTime(autoRefresh.lastRefreshedAt);
  const active = autoRefresh.enabled && !autoRefresh.isPaused;

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-muted/45 px-2 py-1 text-xs',
        className,
      )}
    >
      <button
        type="button"
        aria-pressed={autoRefresh.enabled}
        aria-label={autoRefresh.enabled ? 'Disable auto-refresh' : 'Enable auto-refresh'}
        onClick={autoRefresh.toggleEnabled}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          active
            ? 'bg-[var(--surface-mint)] text-primary'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            active
              ? 'bg-primary animate-pulse'
              : autoRefresh.isPaused && autoRefresh.enabled
                ? 'bg-amber-500'
                : 'bg-muted-foreground/50',
          )}
        />
        <span>
          {autoRefresh.enabled ? (autoRefresh.isPaused ? 'Paused' : 'Auto') : 'Manual'}
        </span>
      </button>

      {autoRefresh.enabled && (
        <select
          aria-label="Auto-refresh interval"
          value={String(autoRefresh.intervalMs)}
          onChange={(e) =>
            autoRefresh.setIntervalMs(Number(e.target.value) as StudioRefreshIntervalMs)
          }
          className="h-6 rounded-md border border-border/70 bg-background px-1.5 text-[11px] font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          {STUDIO_REFRESH_INTERVALS.map((opt) => (
            <option key={opt.value} value={String(opt.value)}>
              {opt.label}
            </option>
          ))}
        </select>
      )}

      <button
        type="button"
        onClick={() => void autoRefresh.refreshNow()}
        disabled={autoRefresh.isRefreshing}
        aria-label="Refresh studio data"
        title="Refresh now"
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-background disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RefreshCw
          className={cn('h-3 w-3 text-primary', autoRefresh.isRefreshing && 'animate-spin')}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">
          {autoRefresh.isRefreshing ? 'Syncing' : 'Refresh'}
        </span>
      </button>

      {syncedLabel && (
        <span
          suppressHydrationWarning
          className="hidden border-l border-border/80 pl-2 text-[11px] tabular-nums text-muted-foreground md:inline"
        >
          {syncedLabel}
        </span>
      )}
    </div>
  );
}

export function StudioWorkspaceNav({
  publicHref = '/',
  publicLabel = 'View Live Site',
  autoRefresh,
}: {
  publicHref?: string;
  publicLabel?: string;
  autoRefresh?: StudioAutoRefreshState;
}) {
  const pathname = usePathname() || '';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-card px-3 py-2 shadow-xs">
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
        <span className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/60 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-secondary-foreground sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          Union Studio
        </span>
        <nav
          aria-label="Union Studio sections"
          className="flex items-center gap-1"
        >
          {STUDIO_NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {autoRefresh && <StudioAutoRefreshControl autoRefresh={autoRefresh} />}
        <Link
          href={publicHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-primary/25 bg-[var(--surface-mint)]/45 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>{publicLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export function StudioListSkeleton({
  rows = 4,
  withThumb = true,
  label = 'Loading entries...',
}: {
  rows?: number;
  withThumb?: boolean;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="mt-3 space-y-2.5 py-1"
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center gap-3 rounded-lg border border-border/50 bg-muted/20 p-2.5 animate-pulse"
        >
          {withThumb && (
            <div className="h-10 w-13 shrink-0 rounded-md bg-muted" />
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-24 rounded bg-muted" />
            <div className="h-3.5 w-3/4 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StudioEmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/15 px-4 py-8 text-center"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface-mint)] text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StudioSegmentedFilter<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: ReadonlyArray<{ key: T; label: string; count?: number }>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex w-full items-center gap-1 rounded-lg border border-border/70 bg-muted/60 p-1',
        className,
      )}
    >
      {options.map((opt) => {
        const selected = opt.key === value;
        return (
          <button
            key={opt.key}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(opt.key)}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selected
                ? 'bg-card text-foreground shadow-xs font-semibold'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  'rounded px-1.5 py-0.2 text-[10px] tabular-nums',
                  selected
                    ? 'bg-primary/10 text-primary'
                    : 'bg-background/60 text-muted-foreground',
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function StudioSwitch({
  id,
  checked,
  onChange,
  label,
  description,
}: {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors',
        checked
          ? 'border-primary/35 bg-primary/5'
          : 'border-border bg-background hover:bg-muted/40'
      )}
    >
      <div className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        {description && (
          <span className="block text-xs text-muted-foreground">{description}</span>
        )}
      </div>
      <div className="relative inline-flex shrink-0 items-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            'flex h-5 w-9 items-center rounded-full p-0.5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
            checked ? 'bg-primary justify-end' : 'bg-muted-foreground/30 justify-start'
          )}
        >
          <span className="h-4 w-4 rounded-full bg-white shadow-xs transition-transform" />
        </span>
      </div>
    </label>
  );
}

export function StudioRichTextarea({
  id,
  label,
  value,
  onChange,
  required,
  rows = 4,
  placeholder,
  hint,
  showReadingTime = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  required?: boolean;
  rows?: number;
  placeholder?: string;
  hint?: string;
  showReadingTime?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  const stats = useMemo(() => {
    const trimmed = value.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n{2,}/).filter(Boolean).length : 0;
    const readMinutes = Math.max(1, Math.ceil(words / 180));
    return { chars: value.length, words, paragraphs, readMinutes };
  }, [value]);

  const cleanSpacing = () => {
    const normalized = value
      .split(/\n{2,}/)
      .map((p) => p.trim().replace(/[ \t]+/g, ' '))
      .filter(Boolean)
      .join('\n\n');
    onChange(normalized);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </Label>
        <div className="flex items-center gap-1.5">
          {value.trim().length > 0 && (
            <button
              type="button"
              onClick={cleanSpacing}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              title="Normalize extra spaces and paragraph breaks"
            >
              <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
              Clean Spacing
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            aria-label={expanded ? `Compact ${label}` : `Expand ${label}`}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            {expanded ? (
              <Minimize2 className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <Textarea
        id={id}
        required={required}
        rows={expanded ? Math.max(rows + 5, 9) : rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="resize-y leading-relaxed"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>{hint ?? 'Use a blank line between paragraphs for clean editorial spacing.'}</span>
        <span className="tabular-nums">
          {stats.words} words · {stats.chars} chars
          {showReadingTime && stats.words > 0 ? ` · ~${stats.readMinutes} min read` : ''}
        </span>
      </div>
    </div>
  );
}

export function StudioListBuilder({
  id,
  label,
  value,
  onChange,
  placeholder = 'Add an item and press Enter...',
  emptyHint = 'No items added yet.',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (nextText: string) => void;
  placeholder?: string;
  emptyHint?: string;
}) {
  const [draftItem, setDraftItem] = useState('');
  const [bulkMode, setBulkMode] = useState(false);

  const items = useMemo(
    () =>
      value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [value]
  );

  const commitItems = (next: string[]) => {
    onChange(next.join('\n'));
  };

  const addItem = () => {
    const clean = draftItem.trim();
    if (!clean) return;
    commitItems([...items, clean]);
    setDraftItem('');
  };

  const removeItem = (idx: number) => {
    commitItems(items.filter((_, i) => i !== idx));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    commitItems(copy);
  };

  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/15 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-primary" aria-hidden="true" />
          <Label htmlFor={bulkMode ? id : `${id}-new`} className="text-sm font-medium text-foreground">
            {label}
          </Label>
          <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
            {items.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setBulkMode((p) => !p)}
          className="text-xs font-medium text-primary hover:underline cursor-pointer"
        >
          {bulkMode ? 'Switch to Item Builder' : 'Bulk Text Mode'}
        </button>
      </div>

      {bulkMode ? (
        <Textarea
          id={id}
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="bg-background text-sm"
        />
      ) : (
        <>
          <div className="flex gap-2">
            <Input
              id={`${id}-new`}
              value={draftItem}
              onChange={(e) => setDraftItem(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addItem();
                }
              }}
              placeholder={placeholder}
              className="h-9 bg-background text-sm"
            />
            <button
              type="button"
              onClick={addItem}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>

          {items.length === 0 ? (
            <p className="py-1 text-xs text-muted-foreground">{emptyHint}</p>
          ) : (
            <ul className="space-y-1.5 pt-1">
              {items.map((item, idx) => (
                <li
                  key={`${idx}-${item.slice(0, 16)}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2 text-foreground">
                    <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate">{item}</span>
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label="Move item up"
                      className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label="Move item down"
                      className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      aria-label={`Remove ${item}`}
                      className="rounded p-1 text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export function StudioSearchInput({
  value,
  onChange,
  placeholder = 'Filter entries...',
  ariaLabel = 'Filter entries',
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-8 bg-background pr-7 pl-8 text-xs"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-1.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
