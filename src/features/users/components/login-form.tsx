'use client';

import Link from 'next/link';
import { GoogleAuthButton } from './google-auth-button';

export type LoginFormProps = {
  /** Override the default role-based redirect after a successful sign in. */
  onSuccess?: (user: { role: string; [key: string]: unknown }) => void;
};

/**
 * Self-contained login form using Google OAuth (`/api/auth/google`).
 */
export function LoginForm({ onSuccess }: LoginFormProps) {
  return (
    <div className="space-y-4">
      <GoogleAuthButton onSuccess={onSuccess} />

      <p className="pt-4 text-center text-[13px] text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
