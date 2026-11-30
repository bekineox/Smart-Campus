import { useState } from 'react';
import { markAuthenticated } from '@/lib/api';
import { resolvePostAuthDestination, ROLE_HOME } from '@/lib/auth-redirect';
import { formatAuthClientError } from './use-email-auth';

export { ROLE_HOME };

export function redirectToRoleHome(role?: string, redirectTo?: string | null) {
  if (typeof window !== 'undefined') {
    window.location.assign(resolvePostAuthDestination(role, redirectTo));
  }
}

interface GoogleCredentialResponse {
  credential?: string;
}

export function useGoogleAuth(options?: {
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
  isRegister?: boolean;
  redirectTo?: string | null;
}) {
  const [error, setError] = useState('');

  const actionName = options?.isRegister ? 'registration' : 'login';

  const handleGoogleSuccess = async (credentialResponse: GoogleCredentialResponse) => {
    setError('');
    if (!credentialResponse?.credential) {
      setError(`Google ${actionName} failed: missing credential token.`);
      return;
    }
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ token: credentialResponse.credential }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `Google ${actionName} failed`);
      }

      const data = await res.json();
      markAuthenticated(data.user);

      if (options?.onSuccess) {
        options.onSuccess(data.user);
      } else {
        redirectToRoleHome(data.user.role, options?.redirectTo);
      }
    } catch (err) {
      setError(formatAuthClientError(err, `Google ${actionName} failed`));
    }
  };

  return {
    error,
    setError,
    handleGoogleSuccess,
  };
}
