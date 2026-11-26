import { useState } from 'react';
import { markAuthenticated } from '@/lib/api';

const ROLE_HOME: Record<string, string> = {
  ADMIN: '/admin/dashboard',
  STAFF: '/department/dashboard',
  STUDENT: '/student/dashboard',
};

interface GoogleCredentialResponse {
  credential?: string;
}

export function useGoogleAuth(options?: {
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
  isRegister?: boolean;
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
      } else if (typeof window !== 'undefined') {
        window.location.assign(ROLE_HOME[data.user.role] ?? '/student/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Google ${actionName} failed`);
    }
  };

  return {
    error,
    setError,
    handleGoogleSuccess,
  };
}
