import { useRef, useState } from 'react';
import { markAuthenticated } from '@/lib/api';
import { redirectToRoleHome } from './use-google-auth';

interface EmailAuthPayload {
  email: string;
  password: string;
  name?: string;
}

export function formatAuthClientError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) {
    return fallback;
  }

  const msg = err.message.trim();
  const lower = msg.toLowerCase();
  if (
    lower === 'failed to fetch' ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('err_connection')
  ) {
    return 'Unable to reach the authentication server. Please verify the Smart Campus server is running and reachable, then try again.';
  }

  return msg || fallback;
}

/**
 * Shared submit handler for `/api/auth/login` and `/api/auth/register`.
 */
export function useEmailAuth(options: {
  mode: 'login' | 'register';
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
  redirectTo?: string | null;
}) {
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);
  const submittingRef = useRef(false);

  const submit = async (payload: EmailAuthPayload) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setError('');
    setIsPending(true);

    const endpoint =
      options.mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const fallbackError =
      options.mode === 'register'
        ? 'Unable to create account. Please check your details.'
        : 'Invalid email or password.';

    try {
      const normalizedPayload: EmailAuthPayload = {
        ...payload,
        email: payload.email.trim().toLowerCase(),
        ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(normalizedPayload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const validationMsg =
          Array.isArray(data?.errors) && data.errors[0]?.message
            ? String(data.errors[0].message)
            : null;
        throw new Error(validationMsg || data?.message || fallbackError);
      }

      markAuthenticated(data.user);

      if (options.onSuccess) {
        options.onSuccess(data.user);
      } else {
        redirectToRoleHome(data.user?.role, options.redirectTo);
      }
    } catch (err) {
      setError(formatAuthClientError(err, fallbackError));
    } finally {
      submittingRef.current = false;
      setIsPending(false);
    }
  };

  return {
    error,
    setError,
    isPending,
    submit,
  };
}
