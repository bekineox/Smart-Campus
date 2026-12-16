'use client';

/**
 * Sidebar Context — Shared collapsed/mobile state between sidebar and layouts.
 *
 * Persists collapsed state to localStorage so it survives page refreshes.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

export type SidebarContextValue = {
  collapsed: boolean;
  setCollapsed: (val: boolean) => void;
  toggleCollapsed: () => void;
  isMobile: boolean;
  mobileOpen: boolean;
  setMobileOpen: (val: boolean) => void;
};

const STORAGE_KEY = 'sidebar-collapsed';
const MOBILE_BREAKPOINT = 768; // px
export const SIDEBAR_WIDTH = 228; // px — expanded (Windows 11 / Vercel precision width)
export const SIDEBAR_COLLAPSED_WIDTH = 56; // px — collapsed icon rail

const SidebarContext = createContext<SidebarContextValue>({
  collapsed: false,
  setCollapsed: () => {},
  toggleCollapsed: () => {},
  isMobile: false,
  mobileOpen: false,
  setMobileOpen: () => {},
});

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsedRaw] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsMobile(e.matches);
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

export function useSidebar(): SidebarContextValue {
  return useContext(SidebarContext);
}
