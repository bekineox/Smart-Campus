'use client';

import { AuthShell } from '@/features/users/components/auth-shell';
import { RegisterForm } from '@/features/users/components/register-form';

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Register with your university email or Google account."
    >
      <RegisterForm />
    </AuthShell>
  );
}
