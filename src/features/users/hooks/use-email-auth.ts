import { useState } from 'react';
import { markAuthenticated } from '@/lib/api';
import { redirectToRoleHome } from './use-google-auth';

interface EmailAuthPayload {
  email: string;
  password: string;
  name?: string;
}

/**
 * Shared submit handler for `/api/auth/login` and `/api/auth/register`.
 */
export function useEmailAuth(options: {
  mode: 'login' | 'register';
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
}) {
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);

  const submit = async (payload: EmailAuthPayload) => {
    setError('');
    setIsPending(true);
    const endpoint =
      options.mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const fallbackError =
      options.mode === 'register'
        ? 'Unable to create account. Please check your details.'
        : 'Invalid email or password.';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(payload),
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
        redirectToRoleHome(data.user?.role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : fallbackError);
    } finally {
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
