'use client';

import { useRegisterPortalTopbar, type PortalTopbarHeader } from './portal-topbar-context';

/**
 * Declares the portal topbar breadcrumb title and subtitle for the current page.
 *
 * Renders nothing: `PortalShell` owns the single persistent `<Topbar />`, so it
 * never remounts on navigation. Safe to render without a `PortalShell` provider
 * (for example in isolated component tests) — it simply becomes a no-op.
 */
export default function PageTopbar({ title, subtitle }: PortalTopbarHeader) {
  useRegisterPortalTopbar({ title, subtitle });
  return null;
}
