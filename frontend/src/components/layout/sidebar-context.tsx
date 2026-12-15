'use client';

/**
 * Sidebar Context — Shared collapsed/mobile state between sidebar and layouts.
 *
 * This context ensures the sidebar and main content area are always in sync.
 * The layout reads `collapsed` to adjust its margin; the sidebar reads and
 * writes it for its own width.
 *
 * Persists collapsed state to localStorage so it survives page refreshes.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

// ─── Types ───────────────────────────────────────────────────────────────────

export type SidebarContextValue = {
  /** Whether the sidebar is in collapsed (icon-only) mode */
  collapsed: boolean;
  /** Toggle or set the collapsed state */
  setCollapsed: (val: boolean) => void;
  /** Toggle collapsed state */
  toggleCollapsed: () => void;
  /** Whether the viewport is mobile-sized */
  isMobile: boolean;
  /** Whether the mobile drawer is open */
  mobileOpen: boolean;
  /** Open or close the mobile drawer */
  setMobileOpen: (val: boolean) => void;
};

// ─── Constants ───────────────────────────────────────────────────────────────

const STORAGE_KEY = 'sidebar-collapsed';
const MOBILE_BREAKPOINT = 768; // px
export const SIDEBAR_WIDTH = 240; // px — expanded
export const SIDEBAR_COLLAPSED_WIDTH = 68; // px — collapsed

// ─── Context ─────────────────────────────────────────────────────────────────

const SidebarContext = createContext<SidebarContextValue>({
  collapsed: false,
  setCollapsed: () => {},
  toggleCollapsed: () => {},
  isMobile: false,
  mobileOpen: false,
  setMobileOpen: () => {},
});

// ─── Provider ────────────────────────────────────────────────────────────────

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsedRaw] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Hydrate collapsed state from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      try {
        setCollapsedRaw(JSON.parse(saved));
      } catch {
        // ignore malformed value
      }
    }
  }, []);

  // Track viewport width for mobile detection
  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsMobile(e.matches);
      // Auto-close mobile drawer when resizing to desktop
      if (!e.matches) setMobileOpen(false);
    };

    handleChange(mql);
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  const setCollapsed = useCallback((val: boolean) => {
    setCollapsedRaw(val);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(val));
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsedRaw((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo<SidebarContextValue>(
    () => ({
      collapsed,
      setCollapsed,
      toggleCollapsed,
      isMobile,
      mobileOpen,
      setMobileOpen,
    }),
    [collapsed, setCollapsed, toggleCollapsed, isMobile, mobileOpen],
  );

  return (
    <SidebarContext.Provider value={value}>
      {children}
    </SidebarContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────

/**
 * Access sidebar state from any component within the provider tree.
 *
 * @example
 * const { collapsed, toggleCollapsed, isMobile, mobileOpen } = useSidebar();
 */
export function useSidebar(): SidebarContextValue {
  return useContext(SidebarContext);
}
