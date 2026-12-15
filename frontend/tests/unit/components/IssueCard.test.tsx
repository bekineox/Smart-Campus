import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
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
  supportVotesCount: 4,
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

  it('does not nest upvote button inside another button and handles clicks independently', () => {
    const onClick = vi.fn();
    const onUpvote = vi.fn((e: React.MouseEvent) => e.stopPropagation());

    render(<IssueCard issue={issue} onClick={onClick} onUpvote={onUpvote} />);

    const titleButton = screen.getByRole('button', { name: 'Broken Light' });
    const upvoteButton = screen.getByRole('button', { name: 'Add support vote' });

    expect(titleButton.contains(upvoteButton)).toBe(false);
    expect(upvoteButton.contains(titleButton)).toBe(false);

    fireEvent.click(upvoteButton);
    expect(onUpvote).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();

    fireEvent.click(titleButton);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
