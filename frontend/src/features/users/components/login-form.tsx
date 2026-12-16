'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from './password-input';
import { GoogleAuthButton } from './google-auth-button';
import { ForgotPasswordForm } from './forgot-password-form';
import { useEmailAuth } from '../hooks/use-email-auth';
import { buildRegisterRedirectUrl } from '@/lib/auth-redirect';

export type LoginFormProps = {
  /** Override the default role-based redirect after a successful sign in. */
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
  /** Optional relative path to return to after successful sign in. */
  redirectTo?: string | null;
};

/**
 * Self-contained login form supporting Email/Password (`/api/auth/login`)
 * and Google OAuth (`/api/auth/google`).
 */
export function LoginForm({ onSuccess, redirectTo }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const effectiveRedirect =
    redirectTo !== undefined
      ? redirectTo
      : typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('redirect')
        : null;

  const { error, isPending, submit } = useEmailAuth({
    mode: 'login',
    onSuccess,
    redirectTo: effectiveRedirect,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submit({ email: email.trim(), password });
  };

  return (
    <div className="space-y-5">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-[13px] font-medium text-destructive"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email" className="text-[13px] font-medium text-foreground">
            Email
          </Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="h-9"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password" className="text-[13px] font-medium text-foreground">
              Password
            </Label>
            <button
              type="button"
              onClick={() => setShowForgotHelp((prev) => !prev)}
              className="rounded-sm text-[12px] font-medium text-[var(--accent-signal-foreground)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Forgot password?
            </button>
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="h-9 w-full font-semibold"
        >
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Continue with Email
        </Button>
      </form>

      {showForgotHelp && (
        <ForgotPasswordForm
          initialEmail={email}
          compact
          onCancel={() => setShowForgotHelp(false)}
        />
      )}

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-border" />
        <span className="mx-3 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Or continue with
        </span>
        <div className="flex-grow border-t border-border" />
      </div>

      <GoogleAuthButton onSuccess={onSuccess} redirectTo={effectiveRedirect} />

      <p className="pt-1 text-center text-[13px] text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link
          href={buildRegisterRedirectUrl(effectiveRedirect)}
          className="font-semibold text-[var(--accent-signal-foreground)] hover:underline"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
