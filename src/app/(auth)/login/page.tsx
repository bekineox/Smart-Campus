'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthShell } from '@/features/users/components/auth-shell';
import { LoginForm } from '@/features/users/components/login-form';

function LoginPageContent() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect');
  return <LoginForm redirectTo={redirectTo} />;
}

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Please sign in with your university email or Google account."
    >
      <Suspense fallback={<LoginForm redirectTo={null} />}>
        <LoginPageContent />
      </Suspense>
    </AuthShell>
  );
}
