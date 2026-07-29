import { render, screen } from '@testing-library/react';
import { IssueCard } from '@/components/issues/issue-card';
describe('IssueCard', () => {
  it('renders title', () => {
    render(<IssueCard issue={{ id: '1', title: 'Broken Light' }} />);
    expect(screen.getByText('Broken Light')).toBeInTheDocument();
  });
});
