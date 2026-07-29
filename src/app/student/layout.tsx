'use client';

import StudentSidebar from '@/components/layout/student-sidebar';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { markAuthenticated, fetchWithAuth } from '@/lib/api';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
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

  return (
    <div className="flex min-h-screen bg-background">
      <StudentSidebar />
      <main className="ml-[240px] flex-1 transition-all duration-300">
        <div className="mx-auto w-full max-w-[1440px]">{children}</div>
      </main>
    </div>
  );
}
