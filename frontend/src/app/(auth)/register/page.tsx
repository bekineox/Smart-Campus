'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthShell } from '@/features/users/components/auth-shell';
import { RegisterForm } from '@/features/users/components/register-form';

function RegisterPageContent() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect');
  return <RegisterForm redirectTo={redirectTo} />;
}

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Register with your university email or Google account."
    >
      <Suspense fallback={<RegisterForm redirectTo={null} />}>
        <RegisterPageContent />
      </Suspense>
    </AuthShell>
  );
}
