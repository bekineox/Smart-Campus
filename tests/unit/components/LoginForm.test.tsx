import { render, screen, act } from '@testing-library/react';
import { LoginForm } from '@/features/users/components/login-form';
import { GoogleOAuthProvider } from '@react-oauth/google';

describe('LoginForm', () => {
  const renderWithGoogle = (ui: React.ReactElement) => {
    return render(
      <GoogleOAuthProvider clientId="test-client-id">
        {ui}
      </GoogleOAuthProvider>
    );
  };

  it('renders email input', () => {
    renderWithGoogle(<LoginForm />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  });

  it('validates before submitting', async () => {
    renderWithGoogle(<LoginForm />);

    await act(async () => {
      screen.getByRole('button', { name: /sign in/i }).click();
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/email/i);
  });
});
