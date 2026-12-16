'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ForgotPasswordFormProps {
  initialEmail?: string;
  compact?: boolean;
  onCancel?: () => void;
}

export function ForgotPasswordForm({
  initialEmail = '',
  compact = false,
  onCancel,
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState(initialEmail);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [directResetPath, setDirectResetPath] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setDirectResetPath(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setError('Please enter your university email address.');
      return;
    }

    setIsPending(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: trimmed }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Failed to send password reset link.');
      }

      setStatusMessage(
        data.message ||
          'If an active account matches that email, password reset instructions have been sent.'
      );
      if (typeof data.resetPath === 'string' && data.resetPath) {
        setDirectResetPath(data.resetPath);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request password reset.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className={compact ? 'rounded-lg border border-border bg-secondary/35 p-4 space-y-3' : 'space-y-4'}>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
            <Mail className="h-3.5 w-3.5 text-[var(--accent-signal)]" aria-hidden="true" />
            Reset your password
          </p>
          {compact && (
            <Link href="/forgot-password" className="text-[11.5px] font-medium text-[var(--accent-signal-foreground)] hover:underline">
              Open reset page
            </Link>
          )}
        </div>
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          Enter your email to receive a 15-minute password reset link. Signed up with Google? Use{' '}
          <strong className="text-foreground">Sign in with Google</strong> or set a password under{' '}
          <strong className="text-foreground">Profile → Security</strong>.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/25 bg-destructive/10 p-2.5 text-[12.5px] font-medium text-destructive"
        >
          {error}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-[12.5px] text-foreground space-y-1.5"
        >
          <p className="flex items-start gap-2 font-medium">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{statusMessage}</span>
          </p>
          {directResetPath && (
            <p className="pl-6">
              <Link href={directResetPath} className="font-semibold text-[var(--accent-signal-foreground)] hover:underline">
                Continue to reset password →
              </Link>
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor={compact ? 'forgot-inline-email' : 'forgot-page-email'} className="text-[12.5px] font-medium">
            Account Email
          </Label>
          <Input
            id={compact ? 'forgot-inline-email' : 'forgot-page-email'}
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="h-9 bg-background"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size={compact ? 'sm' : 'default'} disabled={isPending} className={compact ? '' : 'w-full'}>
            {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Send Reset Link
          </Button>
          {compact && onCancel && (
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
              Close
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
