'use client';

import { useState } from 'react';
import Link from 'next/link';
import { markAuthenticated } from '@/lib/api';
import { GoogleLogin } from '@react-oauth/google';

const ROLE_HOME: Record<string, string> = {
  ADMIN: '/admin/dashboard',
  STAFF: '/department/dashboard',
  STUDENT: '/student/dashboard',
};

export type LoginFormProps = {
  /** Override the default role-based redirect after a successful sign in. */
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
};

/**
 * Self-contained login form.
 *
 * Authenticates against `/api/auth/login` (HttpOnly cookie session) and
 * redirects by role. Uses a full-page navigation on success so server
 * components re-evaluate the fresh cookie session.
 */
export function LoginForm({ onSuccess }: LoginFormProps) {
  const [error, setError] = useState('');

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: credentialResponse.credential }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Google login failed');
      }

      const data = await res.json();
      markAuthenticated(data.user);

      if (onSuccess) {
        onSuccess(data.user);
      } else if (typeof window !== 'undefined') {
        window.location.assign(ROLE_HOME[data.user.role] ?? '/student/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google login failed');
    }
  };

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

      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={() => {
            setError('Google Login Failed');
          }}
          useOneTap
        />
      </div>

      <p className="pt-4 text-center text-[13px] text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
