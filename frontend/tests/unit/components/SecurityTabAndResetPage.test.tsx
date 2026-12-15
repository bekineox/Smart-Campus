import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityTab } from '@/features/users/components/profile/SecurityTab';
import ResetPasswordPage from '@/app/(auth)/reset-password/page';

let currentTokenParam = 'reset-tok-123';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(currentTokenParam ? `token=${currentTokenParam}` : ''),
}));

vi.mock('@/features/users/components/auth-shell', () => ({
  AuthShell: ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

describe('SecurityTab Google OAuth password setup & ResetPasswordPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    currentTokenParam = 'reset-tok-123';
  });

  it('hides Current Password and renders initial Set Account Password mode when hasPassword is false', () => {
    const handlePasswordChange = vi.fn((e: React.FormEvent) => e.preventDefault());

    render(
      <SecurityTab
        currentPassword=""
        setCurrentPassword={vi.fn()}
        newPassword="StrongPassword123"
        setNewPassword={vi.fn()}
        confirmPassword="StrongPassword123"
        setConfirmPassword={vi.fn()}
        handlePasswordChange={handlePasswordChange}
        isPending={false}
        hasPassword={false}
      />
    );

    expect(screen.getByText('Set Account Password')).toBeInTheDocument();
    expect(screen.queryByLabelText('Current Password')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Set Password' }));
    expect(handlePasswordChange).toHaveBeenCalledTimes(1);
  });

  it('shows Current Password and forgot-password link when hasPassword is true', () => {
    render(
      <SecurityTab
        currentPassword=""
        setCurrentPassword={vi.fn()}
        newPassword=""
        setNewPassword={vi.fn()}
        confirmPassword=""
        setConfirmPassword={vi.fn()}
        handlePasswordChange={vi.fn()}
        isPending={false}
        hasPassword
      />
    );

    expect(screen.getByLabelText('Current Password')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /forgot current password\?/i })).toHaveAttribute(
      'href',
      '/forgot-password'
    );
  });

  it('validates passwords and submits POST /api/auth/reset-password on ResetPasswordPage', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          message: 'Your password has been reset. You can now sign in with your new password.',
        }),
        { status: 200 }
      )
    );

    render(<ResetPasswordPage />);

    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'NewCampusPass123' },
    });
    fireEvent.change(screen.getByLabelText('Confirm New Password'), {
      target: { value: 'MismatchPass' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset Password' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.');
    expect(fetchSpy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Confirm New Password'), {
      target: { value: 'NewCampusPass123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset Password' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/auth/reset-password',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ token: 'reset-tok-123', newPassword: 'NewCampusPass123' }),
        })
      );
      expect(screen.getByRole('link', { name: /back to sign in/i })).toHaveAttribute(
        'href',
        '/login'
      );
    });
  });
});
