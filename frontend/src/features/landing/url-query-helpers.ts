/**
 * Lightweight, SSR-safe URL query param helpers for marketing directory filters.
 * Uses `window.history.replaceState` directly so components do not require
 * Next.js `<Suspense>` wrappers and stay fully compatible with isolated unit tests.
 */
export function readUrlSearchParam(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const val = params.get(key);
    return val !== null && val.length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function syncUrlSearchParams(updates: Record<string, string | null | undefined>): void {
  if (typeof window === 'undefined' || typeof window.history?.replaceState !== 'function') {
    return;
  }
  try {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === undefined || value === '' || value === 'all') {
        url.searchParams.delete(key);
      } else {
        url.searchParams.set(key, value);
      }
    }
    const next = `${url.pathname}${url.search}${url.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next !== current) {
      window.history.replaceState(window.history.state, '', next);
    }
  } catch {
    // Ignore history API restrictions in embedded contexts
  }
}

/**
 * Arrow-key handler for horizontal or grid WAI-ARIA APG tablists.
 */
export function getNextTabIndex(
  key: string,
  currentIndex: number,
  total: number
): number | null {
  if (total <= 0) return null;
  if (key === 'ArrowRight' || key === 'ArrowDown') return (currentIndex + 1) % total;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (currentIndex - 1 + total) % total;
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  return null;
}
