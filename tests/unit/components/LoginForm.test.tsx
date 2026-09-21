import { render, screen, act } from '@testing-library/react';
import { LoginForm } from '@/features/users/components/login-form';

describe('LoginForm', () => {
  it('renders email input', () => {
    render(<LoginForm />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  });

  it('validates before submitting', async () => {
    render(<LoginForm />);

    await act(async () => {
      screen.getByRole('button', { name: /sign in/i }).click();
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/email/i);
  });
});
