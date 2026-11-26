'use client';

import Link from 'next/link';
import { AuthShell } from '@/features/users/components/auth-shell';
import { GoogleAuthButton } from '@/features/users/components/google-auth-button';

export default function RegisterPage() {
  return (
    <AuthShell title="Create account" subtitle="Join the Smart Campus community">
      <div className="space-y-4">
        <GoogleAuthButton isRegister />

        <p className="pt-4 text-center text-[13px] text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
