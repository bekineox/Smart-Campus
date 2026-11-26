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

export type LoginFormProps = {
  /** Override the default role-based redirect after a successful sign in. */
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
};

/**
 * Self-contained login form supporting Email/Password (`/api/auth/login`)
 * and Google OAuth (`/api/auth/google`).
 */
export function LoginForm({ onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const { error, isPending, submit } = useEmailAuth({
    mode: 'login',
    onSuccess,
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
            className="h-10"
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
              className="text-[12px] font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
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

        {showForgotHelp && (
          <div
            role="status"
            className="rounded-lg border border-border bg-secondary/50 p-3 text-[12px] leading-relaxed text-muted-foreground"
          >
            Signed up with Google? Use <strong className="text-foreground">Sign in with Google</strong> below.
            Otherwise, contact your campus IT administrator or change your password under{' '}
            <strong className="text-foreground">Profile → Security</strong> once signed in.
          </div>
        )}

        <Button
          type="submit"
          disabled={isPending}
          className="h-10 w-full font-semibold"
        >
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Continue with Email
        </Button>
      </form>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-border" />
        <span className="mx-3 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Or continue with
        </span>
        <div className="flex-grow border-t border-border" />
      </div>

      <GoogleAuthButton onSuccess={onSuccess} />

      <p className="pt-1 text-center text-[13px] text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
