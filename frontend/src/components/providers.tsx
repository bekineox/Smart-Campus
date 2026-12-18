'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { createContext, useContext, useState } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { SessionProvider } from '@/components/providers/session-provider';
import { SidebarProvider } from '@/components/layout/sidebar-context';
import { NotificationProvider } from '@/components/providers/notification-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { ToastProvider } from '@/components/providers/toast-provider';

const GoogleAuthConfiguredContext = createContext<boolean | null>(null);

export function useIsGoogleAuthConfigured(): boolean {
  const configured = useContext(GoogleAuthConfiguredContext);
  // Default to true when rendered directly inside unit tests wrapped with GoogleOAuthProvider
  return configured ?? true;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            gcTime: 10 * 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );
  const rawClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? '';
  const isConfigured = Boolean(rawClientId && rawClientId !== 'dummy_client_id');

  return (
    <GoogleAuthConfiguredContext.Provider value={isConfigured}>
      <GoogleOAuthProvider clientId={isConfigured ? rawClientId : 'unconfigured'}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <ToastProvider>
              <SessionProvider>
                <SidebarProvider>
                  <MotionConfig reducedMotion="user">
                    <NotificationProvider>
                      {children}
                    </NotificationProvider>
                  </MotionConfig>
                </SidebarProvider>
              </SessionProvider>
            </ToastProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </GoogleOAuthProvider>
    </GoogleAuthConfiguredContext.Provider>
  );
}
