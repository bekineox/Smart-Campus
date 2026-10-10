'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { markAuthenticated } from '@/lib/api';
import { AuthShell } from '@/features/users/components/auth-shell';
import { GoogleLogin } from '@react-oauth/google';
import Link from 'next/link';

export default function RegisterPage() {
  const router = useRouter();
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
        throw new Error(errorData.message || 'Google registration failed');
      }

      const data = await res.json();
      markAuthenticated(data.user);

      const role = data.user.role;
      if (role === 'ADMIN') router.push('/admin/dashboard');
      else if (role === 'STAFF') router.push('/department/dashboard');
      else router.push('/student/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google registration failed');
    }
  };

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
