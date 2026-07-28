'use client';

import DepartmentSidebar from '@/components/layout/department-sidebar';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { markAuthenticated, fetchWithAuth } from '@/lib/api';

export default function DepartmentLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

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
      if (profile.role !== 'STAFF') {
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

  return (
    <div className="flex min-h-screen bg-background">
      <DepartmentSidebar />
      <main className="flex-1 ml-[240px] transition-all duration-300">
        {children}
      </main>
    </div>
  );
}
