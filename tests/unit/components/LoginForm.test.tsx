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

  it('renders sign up link', () => {
    renderWithGoogle(<LoginForm />);
    expect(screen.getByRole('link', { name: /register/i })).toBeInTheDocument();
  });
});
