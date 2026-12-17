'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface DashboardSectionTab {
  id: string;
  label: string;
  badge?: ReactNode;
  content: ReactNode;
}

interface DashboardSectionTabsProps {
  tabs: DashboardSectionTab[];
  ariaLabel: string;
  defaultTabId?: string;
  className?: string;
}

/**
 * Lightweight accessible tab strip used to collapse secondary dashboard widgets.
 * Only the active tab's content is mounted so hidden widgets do not fire
 * background queries until the user opens them.
 */
export function DashboardSectionTabs({
  tabs,
  ariaLabel,
  defaultTabId,
  className,
}: DashboardSectionTabsProps) {
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeId, setActiveId] = useState<string>(
    () => defaultTabId ?? tabs[0]?.id ?? ''
  );

  if (tabs.length === 0) return null;

  const activeTab = tabs.find((tab) => tab.id === activeId) ?? tabs[0];
  const activeIndex = tabs.findIndex((tab) => tab.id === activeTab.id);

  const focusTab = (index: number) => {
    const tab = tabs[index];
    if (!tab) return;
    setActiveId(tab.id);
    tabRefs.current[index]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        focusTab((index + 1) % tabs.length);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        focusTab((index - 1 + tabs.length) % tabs.length);
        break;
      case 'Home':
        event.preventDefault();
        focusTab(0);
        break;
      case 'End':
        event.preventDefault();
        focusTab(tabs.length - 1);
        break;
      default:
        break;
    }
  };

  const tabDomId = (id: string) => `${baseId}-tab-${id}`;
  const panelDomId = (id: string) => `${baseId}-panel-${id}`;

  return (
    <div className={cn('space-y-4', className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex flex-wrap gap-1 rounded-lg border border-border bg-muted/40 p-1"
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={tabDomId(tab.id)}
              aria-selected={isActive}
              aria-controls={isActive ? panelDomId(tab.id) : undefined}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                'touch-target inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive
                  ? 'border-border bg-card text-foreground shadow-[inset_0_1px_0_var(--specular-edge)]'
                  : 'border-transparent text-muted-foreground hover:bg-[var(--surface-hover)] hover:text-foreground'
              )}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge !== null && (
                <span
                  className={cn(
                    'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[12px] font-semibold leading-none tabular-nums',
                    isActive
                      ? 'bg-[var(--accent-signal-soft)] text-[var(--accent-signal-foreground)]'
                      : 'bg-secondary text-muted-foreground'
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={panelDomId(activeTab.id)}
        aria-labelledby={tabDomId(activeTab.id)}
        key={activeTab.id}
        tabIndex={activeIndex === -1 ? -1 : 0}
        className="space-y-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {activeTab.content}
      </div>
    </div>
  );
}
