'use client';

import { GoogleLogin } from '@react-oauth/google';
import { useIsGoogleAuthConfigured } from '@/components/providers';
import { useGoogleAuth } from '../hooks/use-google-auth';

interface GoogleAuthButtonProps {
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
  isRegister?: boolean;
}

/**
 * Shared 1-click Google OAuth button with configuration & error handling.
 */
export function GoogleAuthButton({ onSuccess, isRegister = false }: GoogleAuthButtonProps) {
  const isConfigured = useIsGoogleAuthConfigured();
  const { error, setError, handleGoogleSuccess } = useGoogleAuth({
    onSuccess,
    isRegister,
  });

  const failureMessage = isRegister ? 'Google Registration Failed' : 'Google Login Failed';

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
          in <code className="font-mono text-[12px] font-semibold">.env.local</code> and restart the server.
        </div>
      ) : (
        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {
              setError(failureMessage);
            }}
            useOneTap
          />
        </div>
      )}
    </div>
  );
}
