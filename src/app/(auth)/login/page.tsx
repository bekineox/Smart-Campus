'use client';

import { AuthShell } from '@/features/users/components/auth-shell';
import { LoginForm } from '@/features/users/components/login-form';

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Please sign in with your university email or Google account."
    >
      <LoginForm />
    </AuthShell>
  );
}
