import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DuplicateCandidatesList } from '@/features/issues/components/create/DuplicateCandidatesList';

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe('DuplicateCandidatesList', () => {
  it('renders actual candidate statuses instead of defaulting to Reported and handles support state', () => {
    const onSupportDuplicate = vi.fn();

    render(
      <DuplicateCandidatesList
        onSupportDuplicate={onSupportDuplicate}
        candidates={[
          {
            id: 'iss-1',
            title: 'Broken AC in Main Library',
            status: 'IN_PROGRESS',
            location: 'Main Library, 3rd Floor',
            supportVotesCount: 7,
            affectedStudentsCount: 14,
            hasUpvoted: false,
            duplicateScore: 86,
            duplicateReasons: ['similar title', 'similar location'],
            distanceMeters: 12,
          },
          {
            id: 'iss-2',
            title: 'Flickering light in Study Wing',
            status: 'VERIFICATION',
            location: 'Main Library, 3rd Floor',
            supportVotesCount: 3,
            affectedStudentsCount: 0,
            hasUpvoted: true,
            duplicateScore: 62,
            duplicateReasons: ['similar location'],
            distanceMeters: null,
          },
        ]}
      />
    );

    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Verification')).toBeInTheDocument();
    expect(screen.queryByText('Reported')).not.toBeInTheDocument();

    const supportBtn = screen.getByRole('button', { name: /Support existing issue instead/i });
    fireEvent.click(supportBtn);
    expect(onSupportDuplicate).toHaveBeenCalledWith('iss-1');

    const alreadySupportedBtn = screen.getByRole('button', { name: /Already supported/i });
    expect(alreadySupportedBtn).toBeDisabled();
  });
});
