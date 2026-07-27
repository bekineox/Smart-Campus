'use client';

import DepartmentSidebar from '@/components/layout/department-sidebar';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DepartmentLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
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
