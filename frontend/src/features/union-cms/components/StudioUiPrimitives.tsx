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

export function StudioWorkspaceNav({
  publicHref = '/',
  publicLabel = 'View Live Site',
}: {
  publicHref?: string;
  publicLabel?: string;
}) {
  const pathname = usePathname() || '';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/95 px-3.5 py-2.5 shadow-sm backdrop-blur-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="hidden items-center gap-1.5 rounded-lg bg-[#142438] px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-[#F4F0E8] sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[#B98256]" aria-hidden="true" />
          Union Studio
        </span>
        <nav aria-label="Union Studio sections" className="flex flex-wrap items-center gap-1">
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
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <Link
        href={publicHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
      >
        <span>{publicLabel}</span>
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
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
