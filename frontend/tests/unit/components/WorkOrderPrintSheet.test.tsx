import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WorkOrderPrintSheet } from '@/features/issues/components/detail/WorkOrderPrintSheet';
import type { IssueDetailData } from '@/features/issues/components/detail/types';

const sampleIssue: IssueDetailData = {
  id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
  title: 'Power outage in Science Building',
  description: 'Breaker tripped on 2nd floor east wing.',
  category: 'ELECTRICITY',
  status: 'ASSIGNED',
  priority: 'CRITICAL',
  location: 'Science Building, 2nd Floor',
  latitude: 9.03012,
  longitude: 38.76521,
  affectedStudentsCount: 45,
  impactLevel: 'HIGH',
  createdAt: new Date('2026-11-26T08:00:00Z').toISOString(),
  updatedAt: new Date('2026-11-26T08:30:00Z').toISOString(),
  author: { name: 'Bob Student', email: 'bob@student.edu' },
  assignedDepartment: { id: 'dept-1', name: 'Electricity' },
  assignedStaff: { id: 'staff-1', name: 'Alex Tech', email: 'alex@university.edu' },
  images: [{ secure_url: 'https://res.cloudinary.com/demo/before.jpg', public_id: 'img-1' }],
};

describe('WorkOrderPrintSheet', () => {
  it('renders ticket ID, location, GPS coordinates, description, before photo, and assignee', () => {
    render(<WorkOrderPrintSheet issue={sampleIssue} />);

    expect(screen.getByText('Power outage in Science Building')).toBeInTheDocument();
    expect(screen.getByText('Science Building, 2nd Floor')).toBeInTheDocument();
    expect(screen.getByText(/9\.03012, 38\.76521/)).toBeInTheDocument();
    expect(screen.getByText('Breaker tripped on 2nd floor east wing.')).toBeInTheDocument();
    expect(screen.getByText(/Electricity · Alex Tech/)).toBeInTheDocument();
    expect(screen.getByAltText('Before evidence 1')).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/before.jpg'
    );
  });
});
