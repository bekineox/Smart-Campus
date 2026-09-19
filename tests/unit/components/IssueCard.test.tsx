import { render, screen } from '@testing-library/react';
import { IssueCard } from '@/features/issues/components/issue-card';
import type { IssueLike } from '@/lib/design-system';

const issue: IssueLike = {
  id: '1',
  title: 'Broken Light',
  category: 'ELECTRICITY',
  status: 'REPORTED',
  location: 'Block B, Room 204',
  description: 'The hallway light on floor 2 is flickering constantly.',
  priority: 'MEDIUM',
  createdAt: new Date('2026-01-01T08:00:00Z').toISOString(),
  updatedAt: new Date('2026-01-01T08:00:00Z').toISOString(),
};

describe('IssueCard', () => {
  it('renders title', () => {
    render(<IssueCard issue={issue} />);
    expect(screen.getByText('Broken Light')).toBeInTheDocument();
  });

  it('renders location and status', () => {
    render(<IssueCard issue={issue} />);
    expect(screen.getByText('Block B, Room 204')).toBeInTheDocument();
  });
});
