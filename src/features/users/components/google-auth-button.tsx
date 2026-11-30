'use client';

import { useEffect, useRef } from 'react';
import { useGoogleOAuth } from '@react-oauth/google';
import { useIsGoogleAuthConfigured } from '@/components/providers';
import { useGoogleAuth } from '../hooks/use-google-auth';

interface GoogleAuthButtonProps {
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
  isRegister?: boolean;
  redirectTo?: string | null;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      width?: number;
      locale?: string;
    }
  ) => void;
}

type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: GoogleAccountsId;
    };
  };
};

// Keep GSI initialization once per clientId across React StrictMode remounts and /login <-> /register transitions
let initializedClientId: string | null = null;
const gsiHandlers: {
  onSuccess?: (response: { credential?: string }) => void;
  onError?: () => void;
} = {};

/**
 * Shared 1-click Google OAuth button with configuration & error handling.
 */
export function GoogleAuthButton({
  onSuccess,
  isRegister = false,
  redirectTo,
}: GoogleAuthButtonProps) {
  const isConfigured = useIsGoogleAuthConfigured();
  const { clientId, locale, scriptLoadedSuccessfully } = useGoogleOAuth();
  const btnContainerRef = useRef<HTMLDivElement>(null);
  const { error, setError, handleGoogleSuccess } = useGoogleAuth({
    onSuccess,
    isRegister,
    redirectTo,
  });

  const failureMessage = isRegister ? 'Google Registration Failed' : 'Google Login Failed';

  useEffect(() => {
    gsiHandlers.onSuccess = handleGoogleSuccess;
    gsiHandlers.onError = () => setError(failureMessage);
  }, [handleGoogleSuccess, setError, failureMessage]);

  useEffect(() => {
    if (!isConfigured || !scriptLoadedSuccessfully || !btnContainerRef.current) {
      return;
    }

    const gsi = (window as GoogleWindow).google?.accounts?.id;
    if (!gsi) {
      return;
    }

    if (initializedClientId !== clientId) {
      gsi.initialize({
        client_id: clientId,
        callback: (credentialResponse) => {
          if (!credentialResponse?.credential) {
            gsiHandlers.onError?.();
            return;
          }
          gsiHandlers.onSuccess?.(credentialResponse);
        },
      });
      initializedClientId = clientId;
    }

    const container = btnContainerRef.current;
    const width = Math.min(376, Math.max(240, container.clientWidth || 360));
    container.innerHTML = '';
    gsi.renderButton(container, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: isRegister ? 'signup_with' : 'signin_with',
      width,
      ...(locale ? { locale } : {}),
    });

    return () => {
      container.innerHTML = '';
    };
  }, [clientId, isConfigured, isRegister, locale, scriptLoadedSuccessfully]);

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-[13px] font-medium text-destructive"
        >
          {error}
        </div>
      )}

      {!isConfigured ? (
        <div
          role="status"
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[13px] text-amber-800 dark:text-amber-300"
        >
          Google Sign-In is not configured yet. Set{' '}
          <code className="font-mono text-[12px] font-semibold">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code>{' '}
          in <code className="font-mono text-[12px] font-semibold">.env</code> and restart the server.
        </div>
      ) : (
        <div className="flex w-full justify-center">
          <div ref={btnContainerRef} className="flex w-full justify-center" style={{ minHeight: 40 }} />
        </div>
      )}
    </div>
  );
}
