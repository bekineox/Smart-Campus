'use client';

import Sidebar from '@/components/layout/sidebar';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { markAuthenticated, fetchWithAuth } from '@/lib/api';
import { useSidebar, SIDEBAR_WIDTH, SIDEBAR_COLLAPSED_WIDTH } from '@/components/layout/sidebar-context';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { collapsed, isMobile } = useSidebar();

  useEffect(() => {
    let cancelled = false;

    async function verifySession() {
      const response = await fetchWithAuth('/api/auth/profile', { credentials: 'include' });
      if (!response.ok) {
        router.push('/login');
        return;
      }
      const profile = await response.json();
      if (cancelled) return;
      if (profile.role !== 'STUDENT') {
        router.push('/login');
        return;
      }
      markAuthenticated(profile);
    }

    verifySession().catch(() => router.push('/login'));
    return () => {
      cancelled = true;
    };
  }, [router]);

  const marginLeft = isMobile ? 0 : collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main
        className="flex-1 transition-[margin-left] duration-200 ease-out"
        style={{ marginLeft }}
      >
        <div className="mx-auto w-full max-w-[1440px]">{children}</div>
      </main>
    </div>
  );
}
