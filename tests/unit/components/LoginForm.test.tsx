import { render, screen } from '@testing-library/react';
import { LoginForm } from '@/components/auth/login-form';

describe('LoginForm', () => {
  it('renders email input', () => {
    render(<LoginForm />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  });

  it('validates before submitting', async () => {
    render(<LoginForm />);
    screen.getByRole('button', { name: /sign in/i }).click();
    expect(await screen.findByRole('alert')).toHaveTextContent(/email/i);
  });
});
