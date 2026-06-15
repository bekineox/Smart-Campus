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
      <main className="flex-1 ml-[240px] transition-all duration-300">
        {children}
      </main>
    </div>
  );
}
