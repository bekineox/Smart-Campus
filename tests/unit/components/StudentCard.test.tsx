import { render, screen } from '@testing-library/react';
import { StudentCard } from '@/components/issues/student-card';

describe('StudentCard', () => {
  it('renders student info', () => {
    render(<StudentCard student={{ id: '1', name: 'Alice' }} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });
});
