'use client';

import AdminSidebar from '@/components/layout/admin-sidebar';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    
    // Check if user is actually an admin
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.role !== 'ADMIN') {
        router.push('/login'); // Or a 'Not Authorized' page
        return;
      }
    } catch (e) {
      router.push('/login');
    }
  }, [router]);

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 ml-[240px] transition-all duration-300">
        {children}
      </main>
    </div>
  );
}
