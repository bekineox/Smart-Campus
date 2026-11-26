import { render, screen } from '@testing-library/react';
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

  it('renders email/password inputs, forgot password trigger, and sign up link', () => {
    renderWithGoogle(<LoginForm />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with email/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /forgot password\?/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign up/i })).toHaveAttribute('href', '/register');
  });
});
