'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from './password-input';
import { GoogleAuthButton } from './google-auth-button';
import { useEmailAuth } from '../hooks/use-email-auth';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';

export type RegisterFormProps = {
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
  redirectTo?: string | null;
};

/**
 * Self-contained registration form supporting Email/Password (`/api/auth/register`)
 * and Google OAuth (`/api/auth/google`).
 */
export function RegisterForm({ onSuccess, redirectTo }: RegisterFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const effectiveRedirect =
    redirectTo !== undefined
      ? redirectTo
      : typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('redirect')
        : null;

  const { error, isPending, submit } = useEmailAuth({
    mode: 'register',
    onSuccess,
    redirectTo: effectiveRedirect,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submit({
      name: name.trim(),
      email: email.trim(),
      password,
    });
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
          <Label htmlFor="register-name" className="text-[13px] font-medium text-foreground">
            Full Name
          </Label>
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Alex Johnson"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            required
            className="h-9"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-email" className="text-[13px] font-medium text-foreground">
            Email
          </Label>
          <Input
            id="register-email"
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
          <Label htmlFor="register-password" className="text-[13px] font-medium text-foreground">
            Password
          </Label>
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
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

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-border" />
        <span className="mx-3 shrink-0 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
          Or continue with
        </span>
        <div className="flex-grow border-t border-border" />
      </div>

      <GoogleAuthButton isRegister onSuccess={onSuccess} redirectTo={effectiveRedirect} />

      <p className="pt-1 text-center text-[13px] text-muted-foreground">
        Already have an account?{' '}
        <Link
          href={buildLoginRedirectUrl(effectiveRedirect)}
          className="font-semibold text-[var(--accent-signal-foreground)] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
