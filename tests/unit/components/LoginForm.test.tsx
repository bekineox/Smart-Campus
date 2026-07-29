import { render, screen } from '@testing-library/react';
import { LoginForm } from '@/components/auth/login-form';
describe('LoginForm', () => {
  it('renders email input', () => {
    render(<LoginForm />);
    expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument();
  });
});
