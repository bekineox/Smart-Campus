'use client';

import StudentSidebar from '@/components/layout/student-sidebar';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    // We should ideally decode JWT to ensure they are a student
    // For now, if they don't have a token, kick them out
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
