'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { SessionProvider } from '@/components/providers/session-provider';
import { SidebarProvider } from '@/components/layout/sidebar-context';
import { NotificationProvider } from '@/components/providers/notification-provider';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || 'dummy_client_id'}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <SidebarProvider>
            <NotificationProvider>
              {children}
            </NotificationProvider>
          </SidebarProvider>
        </SessionProvider>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  );
}

