import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from '@/features/users/components/login-form';
import { GoogleOAuthProvider } from '@react-oauth/google';

describe('LoginForm', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderWithGoogle = (ui: React.ReactElement) => {
    return render(
      <GoogleOAuthProvider clientId="test-client-id">
        {ui}
      </GoogleOAuthProvider>
    );
  };

  it('renders email/password inputs, forgot password trigger, and sign up link', () => {
    renderWithGoogle(<LoginForm />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with email/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /forgot password\?/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign up/i })).toHaveAttribute('href', '/register');
  });

  it('opens interactive password reset request form and posts to /api/auth/forgot-password', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          message: 'If an active account matches that email, password reset instructions have been sent.',
        }),
        { status: 200 }
      )
    );

    renderWithGoogle(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/^email$/i), {
      target: { value: 'student@campus.edu' },
    });
    fireEvent.click(screen.getByRole('button', { name: /forgot password\?/i }));

    expect(screen.getByLabelText(/account email/i)).toHaveValue('student@campus.edu');
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/auth/forgot-password',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ email: 'student@campus.edu' }),
        })
      );
      expect(
        screen.getByText(/password reset instructions have been sent/i)
      ).toBeInTheDocument();
    });
  });
});
