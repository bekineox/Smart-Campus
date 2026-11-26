'use client';

import { AuthShell } from '@/features/users/components/auth-shell';
import { GoogleLogin } from '@react-oauth/google';
import Link from 'next/link';
import { useGoogleAuth } from '@/features/users/hooks/use-google-auth';

export default function RegisterPage() {
  const { error, setError, handleGoogleSuccess } = useGoogleAuth({ isRegister: true });

  return (
    <AuthShell title="Create account" subtitle="Join the Smart Campus community">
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
              setError('Google Registration Failed');
            }}
            useOneTap
          />
        </div>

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
