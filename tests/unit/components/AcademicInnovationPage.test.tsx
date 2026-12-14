import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { AcademicInnovationPage } from '@/features/landing/AcademicInnovationPage';

beforeAll(() => {
  if (typeof globalThis.IntersectionObserver === 'undefined') {
    globalThis.IntersectionObserver = class IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [];
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    } as unknown as typeof IntersectionObserver;
  }
});

describe('AcademicInnovationPage (AMU Student Union Academic & Innovation)', () => {
  it('renders hero, breadcrumb, disciplines directory, innovation stories, programs, and CTA', () => {
    render(<AcademicInnovationPage />);

    expect(
      screen.getByRole('heading', { name: /Think boldly\.\s*Create what's next\./i })
    ).toBeInTheDocument();

    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /Academic & innovation communities\./i })
    ).toBeInTheDocument();
    expect(screen.getByText('Computer Science and Technology')).toBeInTheDocument();
    expect(screen.getByText('Engineering and Robotics')).toBeInTheDocument();
    expect(screen.getByText('Science and Research')).toBeInTheDocument();
    expect(screen.getByText('Entrepreneurship and Startups')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /Ideas taking shape on campus\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Lake Chamo Smart Hydrology & River-Level Sensor Network/i)
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: /Put your curiosity to work\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Your next big idea starts with a community\./i })
    ).toBeInTheDocument();
  });

  it('filters academic disciplines live and supports empty state reset', () => {
    render(<AcademicInnovationPage />);

    const filterInput = screen.getByLabelText(/Filter academic communities/i);
    fireEvent.change(filterInput, { target: { value: 'Robotics' } });

    expect(screen.getByText('Engineering and Robotics')).toBeInTheDocument();
    expect(screen.queryByText('Business and Economics')).not.toBeInTheDocument();

    fireEvent.change(filterInput, { target: { value: 'nonexistent-lab-xyz' } });
    expect(screen.getByText('No matching disciplines or labs found')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset Filter/i }));
    expect(screen.getByText('Business and Economics')).toBeInTheDocument();
  });

  it('opens InitiativeModal from Join Circle and submits an initiative proposal', () => {
    render(<AcademicInnovationPage />);

    const joinButtons = screen.getAllByRole('button', { name: /Join Circle/i });
    fireEvent.click(joinButtons[0]);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const titleInput = screen.getByLabelText(/Initiative or Society Title/i) as HTMLInputElement;
    expect(titleInput.value).toBe('Science and Research');

    const descInput = screen.getByLabelText(/Research or Project Focus/i);
    fireEvent.change(descInput, {
      target: { value: 'Undergraduate water quality sensor study group.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Initiative/i }));
    expect(screen.getByText(/Initiative proposal logged/i)).toBeInTheDocument();
  });
});
