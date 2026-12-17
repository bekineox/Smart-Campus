'use client';

/**
 * Shared portal topbar header state.
 *
 * `PortalShell` renders a single persistent `Topbar`. Pages declare their
 * breadcrumb title / subtitle through `<PageTopbar>` (see `page-topbar.tsx`),
 * which registers into this context instead of rendering another topbar.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface PortalTopbarHeader {
  title?: string;
  subtitle?: string;
}

interface PortalTopbarEntry extends PortalTopbarHeader {
  id: string;
}

interface PortalTopbarActions {
  setHeader: (id: string, header: PortalTopbarHeader) => void;
  clearHeader: (id: string) => void;
}

const PortalTopbarHeaderContext = createContext<PortalTopbarHeader>({});
const PortalTopbarActionsContext = createContext<PortalTopbarActions | null>(null);

export function PortalTopbarProvider({ children }: { children: ReactNode }) {
  const [entry, setEntry] = useState<PortalTopbarEntry | null>(null);

  const setHeader = useCallback((id: string, header: PortalTopbarHeader) => {
    setEntry((prev) => {
      if (
        prev &&
        prev.id === id &&
        prev.title === header.title &&
        prev.subtitle === header.subtitle
      ) {
        return prev;
      }
      return { id, title: header.title, subtitle: header.subtitle };
    });
  }, []);

  const clearHeader = useCallback((id: string) => {
    setEntry((prev) => (prev && prev.id === id ? null : prev));
  }, []);

  const actions = useMemo(() => ({ setHeader, clearHeader }), [setHeader, clearHeader]);
  const header = useMemo<PortalTopbarHeader>(
    () => ({ title: entry?.title, subtitle: entry?.subtitle }),
    [entry?.title, entry?.subtitle],
  );

  return (
    <PortalTopbarActionsContext.Provider value={actions}>
      <PortalTopbarHeaderContext.Provider value={header}>
        {children}
      </PortalTopbarHeaderContext.Provider>
    </PortalTopbarActionsContext.Provider>
  );
}

/** Reads the active page's topbar title/subtitle (used by the persistent Topbar). */
export function usePortalTopbarHeader(): PortalTopbarHeader {
  return useContext(PortalTopbarHeaderContext);
}

/** Registers the active page's title/subtitle with the persistent portal topbar. */
export function useRegisterPortalTopbar(header: PortalTopbarHeader): void {
  const actions = useContext(PortalTopbarActionsContext);
  const { title, subtitle } = header;
  const id = useMemo(() => Symbol('portal-topbar-page'), []);

  // Layout effect avoids a visible title flicker on client-side navigation.
  useIsomorphicLayoutEffect(() => {
    if (!actions) return;
    const key = String(id);
    actions.setHeader(key, { title, subtitle });
    return () => actions.clearHeader(key);
  }, [actions, id, title, subtitle]);
}
