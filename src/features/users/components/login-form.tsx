'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { LoginSchema } from '@/shared';
import { markAuthenticated } from '@/lib/api';
import { GoogleLogin } from '@react-oauth/google';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const result = LoginSchema.safeParse({ email, password });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }

    setIsPending(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(result.data),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Invalid email or password');
      }

      const data = await response.json();
      markAuthenticated(data.user);

      if (onSuccess) {
        onSuccess(data.user);
      } else if (typeof window !== 'undefined') {
        window.location.assign(ROLE_HOME[data.user.role] ?? '/student/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password');
    } finally {
      setIsPending(false);
    }
  };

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
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-[13px] font-medium text-destructive"
        >
          {error}
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="email" className="text-[13px] font-medium">
          Email
        </Label>
        <Input
          id="email"
          type="email"
          placeholder="you@university.edu"
          className="h-10 rounded-lg"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password" className="text-[13px] font-medium">
          Password
        </Label>
        <Input
          id="password"
          type="password"
          className="h-10 rounded-lg"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <Button
        type="submit"
        className="mt-2 h-10 w-full rounded-lg text-[14px] font-semibold"
        disabled={isPending}
      >
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Signing in...
          </>
        ) : (
          'Sign In'
        )}
      </Button>

      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-[13px] uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>

      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={() => {
            setError('Google Login Failed');
          }}
          useOneTap
        />
      </div>

      <p className="pt-2 text-center text-[13px] text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Register
        </Link>
      </p>
    </form>
  );
}
