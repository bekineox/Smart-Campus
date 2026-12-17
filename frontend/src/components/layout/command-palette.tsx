'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import {
  Bell,
  CornerDownLeft,
  FileText,
  Loader2,
  LogOut,
  Moon,
  QrCode,
  Search,
  Settings,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { logout } from '@/lib/api';
import { useSession } from '@/components/providers/session-provider';
import { useTheme } from '@/components/providers/theme-provider';
import { getNavigationForRole } from '@/lib/navigation.config';
import { fetchIssuesPage } from '@/features/issues/utils/fetch-issues';
import { formatIssueTicketId } from '@/lib/design-system';
import { useCampusAssets } from '@/features/issues/hooks/use-campus-assets';
import {
  buildStudentQuickReportPath,
  parseQrScanParams,
  searchAssetPresets,
} from '@/features/issues/utils/qr-location';

interface PaletteAction {
  id: string;
  label: string;
  group: string;
  icon: LucideIcon;
  shortcut?: string;
  keywords?: string;
  onSelect: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function parseChordKey(shortcut?: string): string | null {
  if (!shortcut) return null;
  const match = shortcut.match(/^G\s+then\s+([A-Za-z0-9])$/i);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Global Command Palette (`Ctrl+K` / `Cmd+K`) + `G then <key>` chord navigator.
 * Opens instantaneously for 100+/day keyboard-first workflows using true Acrylic glass.
 */
export function CommandPalette() {
  const router = useRouter();
  const { role, isManager, roleBasePath } = useSession();
  const { theme, toggleTheme } = useTheme();
  const { assets } = useCampusAssets();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [liveIssues, setLiveIssues] = useState<
    Array<{ id: string; title: string; category: string; location: string; status: string }>
  >([]);
  const [isSearchingIssues, setIsSearchingIssues] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingGRef = useRef(false);
  const chordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navConfig = useMemo(
    () => getNavigationForRole(role, { isManager }),
    [role, isManager]
  );

  const actions = useMemo<PaletteAction[]>(() => {
    const items: PaletteAction[] = [];

    for (const group of navConfig.groups) {
      for (const item of group.items) {
        if (item.children && item.children.length > 0) {
          for (const child of item.children) {
            items.push({
              id: `nav-${child.href}`,
              label: `${item.label} — ${child.label}`,
              group: group.label,
              icon: child.icon,
              shortcut: child.shortcut,
              keywords: `${group.label} ${item.label} ${child.label} ${child.href}`,
              onSelect: () => router.push(child.href),
            });
          }
        } else {
          items.push({
            id: `nav-${item.href}`,
            label: item.label,
            group: group.label,
            icon: item.icon,
            shortcut: item.shortcut,
            keywords: `${group.label} ${item.label} ${item.href}`,
            onSelect: () => router.push(item.href),
          });
        }
      }
    }

    items.push(
      {
        id: 'action-notifications',
        label: 'Notifications',
        group: 'Quick Actions',
        icon: Bell,
        shortcut: 'G then N',
        keywords: 'alerts inbox unread',
        onSelect: () => router.push(`${roleBasePath}/notifications`),
      },
      {
        id: 'action-profile',
        label: 'Profile & Settings',
        group: 'Quick Actions',
        icon: Settings,
        shortcut: 'G then P',
        keywords: 'account security password sessions',
        onSelect: () => router.push(navConfig.profileHref),
      },
      {
        id: 'action-theme',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        group: 'Quick Actions',
        icon: theme === 'dark' ? Sun : Moon,
        keywords: 'theme appearance color dark light',
        onSelect: () => toggleTheme(),
      },
      {
        id: 'action-logout',
        label: 'Sign Out',
        group: 'Account',
        icon: LogOut,
        keywords: 'logout exit session',
        onSelect: () => {
          void logout();
        },
      }
    );

    return items;
  }, [navConfig, roleBasePath, router, theme, toggleTheme]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      setLiveIssues([]);
      setIsSearchingIssues(false);
      return;
    }

    let cancelled = false;
    setIsSearchingIssues(true);

    const timer = window.setTimeout(() => {
      fetchIssuesPage<{
        id: string;
        title: string;
        category: string;
        location: string;
        status: string;
      }>({ search: trimmed, limit: 5 })
        .then(({ data }) => {
          if (!cancelled) {
            setLiveIssues(data);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setLiveIssues([]);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setIsSearchingIssues(false);
          }
        });
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const filteredActions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const baseMatches = !trimmed
      ? actions
      : actions.filter(
          (action) =>
            action.label.toLowerCase().includes(trimmed) ||
            action.group.toLowerCase().includes(trimmed) ||
            (action.keywords?.toLowerCase().includes(trimmed) ?? false)
        );

    if (trimmed.length < 2) {
      return baseMatches;
    }

    const issueActions: PaletteAction[] = liveIssues.map((issue) => ({
      id: `issue-${issue.id}`,
      label: `${formatIssueTicketId(issue.id, issue.category)} · ${issue.title}`,
      group: 'Matching Tickets',
      icon: FileText,
      keywords: `${issue.location} ${issue.status}`,
      onSelect: () => router.push(`${roleBasePath}/issues/${issue.id}`),
    }));

    const matchedAssets = searchAssetPresets(trimmed, assets).slice(0, 4);
    const assetActions: PaletteAction[] = matchedAssets.map((asset) => {
      const targetUrl =
        role === 'STUDENT' || !role
          ? buildStudentQuickReportPath(
              parseQrScanParams(new URLSearchParams({ assetId: asset.assetId }), assets)!,
              { quick: true }
            )
          : `${roleBasePath}/qr-stickers/preview?assetId=${encodeURIComponent(asset.assetId)}`;

      return {
        id: `asset-${asset.assetId}`,
        label: `${asset.assetId} · ${asset.building} (${asset.room})`,
        group: 'Campus Assets & QR',
        icon: QrCode,
        keywords: `${asset.assetLabel} ${asset.category}`,
        onSelect: () => router.push(targetUrl),
      };
    });

    return [...issueActions, ...assetActions, ...baseMatches];
  }, [actions, assets, liveIssues, query, role, roleBasePath, router]);

  const groupedActions = useMemo(() => {
    const groups = new Map<string, PaletteAction[]>();
    for (const action of filteredActions) {
      const list = groups.get(action.group) ?? [];
      list.push(action);
      groups.set(action.group, list);
    }
    return Array.from(groups.entries());
  }, [filteredActions]);

  useEffect(() => {
    const clearChord = () => {
      pendingGRef.current = false;
      if (chordTimerRef.current) {
        clearTimeout(chordTimerRef.current);
        chordTimerRef.current = null;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (next) {
            setQuery('');
            setActiveIndex(0);
          }
          return next;
        });
        clearChord();
        return;
      }

      if (open || e.metaKey || e.ctrlKey || e.altKey || isEditableElement(e.target)) {
        return;
      }

      const key = e.key.toLowerCase();

      if (pendingGRef.current) {
        const match = actions.find((a) => parseChordKey(a.shortcut) === key);
        clearChord();
        if (match) {
          e.preventDefault();
          match.onSelect();
        }
        return;
      }

      if (key === 'g') {
        pendingGRef.current = true;
        chordTimerRef.current = setTimeout(clearChord, 900);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearChord();
    };
  }, [actions, open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const handleSelect = (action: PaletteAction) => {
    setOpen(false);
    setQuery('');
    action.onSelect();
  };

  const handleListKeyDown = (e: React.KeyboardEvent) => {
    if (filteredActions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredActions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredActions.length) % filteredActions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredActions[activeIndex] ?? filteredActions[0];
      if (target) handleSelect(target);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setQuery('');
          setActiveIndex(0);
          setOpen(true);
        }}
        className="touch-target inline-flex h-8 items-center gap-2 rounded-md border border-border bg-card/70 px-2.5 text-[12px] text-muted-foreground shadow-[inset_0_1px_0_var(--specular-edge)] transition-colors duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Open quick navigation (Ctrl+K)"
      >
        <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Command...</span>
        <kbd className="hidden items-center gap-0.5 rounded border border-border bg-background/80 px-1.5 py-0.5 font-mono text-[12px] font-medium text-muted-foreground md:inline-flex">
          ⌘K
        </kbd>
      </button>

      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
          <DialogPrimitive.Popup
            onKeyDown={handleListKeyDown}
            className="acrylic-surface fixed top-[16%] left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-lg outline-none"
          >
            <DialogPrimitive.Title className="sr-only">
              Quick navigation command palette
            </DialogPrimitive.Title>
            <div className="flex items-center border-b border-border px-3.5">
              <Search className="mr-2.5 h-4 w-4 shrink-0 text-[var(--accent-signal)]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Search tickets, QR assets, or commands..."
                className="h-11 w-full bg-transparent text-[13.5px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                aria-label="Search navigation, tickets, and campus assets"
              />
              {isSearchingIssues && (
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-[var(--accent-signal)]" aria-hidden="true" />
              )}
              <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[12px] text-muted-foreground">
                Esc
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-1.5">
              {filteredActions.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-muted-foreground">
                  No matching commands, tickets, or assets found.
                </p>
              ) : (
                groupedActions.map(([groupName, groupItems]) => (
                  <div key={groupName} className="mb-2 last:mb-0">
                    <p className="px-2.5 py-1 font-mono text-[12px] font-medium uppercase tracking-wider text-muted-foreground">
                      {groupName}
                    </p>
                    <div className="space-y-0.5">
                      {groupItems.map((action) => {
                        const globalIndex = filteredActions.findIndex((a) => a.id === action.id);
                        const isActive = globalIndex === activeIndex;
                        const Icon = action.icon;
                        const keys = action.shortcut
                          ? action.shortcut.replace(/\s+then\s+/i, ' ').split(/\s+/)
                          : null;

                        return (
                          <button
                            key={action.id}
                            type="button"
                            onMouseEnter={() => setActiveIndex(globalIndex)}
                            onClick={() => handleSelect(action)}
                            className={cn(
                              'relative flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-[13px] transition-colors',
                              isActive
                                ? 'bg-[var(--accent-signal-soft)] font-medium text-foreground'
                                : 'text-foreground hover:bg-[var(--sidebar-item-hover)]'
                            )}
                          >
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="absolute top-1/2 left-0 h-4 w-[2.5px] -translate-y-1/2 rounded-full bg-[var(--accent-signal)]"
                              />
                            )}
                            <span className="flex items-center gap-2.5 truncate">
                              <Icon
                                className={cn(
                                  'h-3.5 w-3.5 shrink-0',
                                  isActive ? 'text-[var(--accent-signal)]' : 'text-muted-foreground'
                                )}
                                aria-hidden="true"
                              />
                              <span className="truncate">{action.label}</span>
                            </span>
                            <span className="ml-3 flex shrink-0 items-center gap-1.5">
                              {keys && (
                                <span className="inline-flex items-center gap-0.5">
                                  {keys.map((k) => (
                                    <kbd
                                      key={k}
                                      className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[12px] text-muted-foreground"
                                    >
                                      {k}
                                    </kbd>
                                  ))}
                                </span>
                              )}
                              {isActive && (
                                <CornerDownLeft className="h-3.5 w-3.5 text-[var(--accent-signal)]" aria-hidden="true" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
