'use client';

import Link from 'next/link';
import { AuthShell } from '@/features/users/components/auth-shell';
import { ForgotPasswordForm } from '@/features/users/components/forgot-password-form';

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your university email address to receive a password reset link."
    >
      <div className="space-y-5">
        <ForgotPasswordForm />

        <p className="text-center text-[13px] text-muted-foreground">
          Remembered your password?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
