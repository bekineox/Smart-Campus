'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useState } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { SessionProvider } from '@/components/providers/session-provider';
import { SidebarProvider } from '@/components/layout/sidebar-context';
import { NotificationProvider } from '@/components/providers/notification-provider';

const GoogleAuthConfiguredContext = createContext<boolean | null>(null);

export function useIsGoogleAuthConfigured(): boolean {
  const configured = useContext(GoogleAuthConfiguredContext);
  // Default to true when rendered directly inside unit tests wrapped with GoogleOAuthProvider
  return configured ?? true;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const rawClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? '';
  const isConfigured = Boolean(rawClientId && rawClientId !== 'dummy_client_id');

  return (
    <GoogleAuthConfiguredContext.Provider value={isConfigured}>
      <GoogleOAuthProvider clientId={isConfigured ? rawClientId : 'unconfigured'}>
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
    </GoogleAuthConfiguredContext.Provider>
  );
}
