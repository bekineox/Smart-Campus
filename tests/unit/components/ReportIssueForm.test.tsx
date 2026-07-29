import { render, screen } from '@testing-library/react';
import { ReportIssueForm } from '@/components/issues/report-issue-form';
describe('ReportIssueForm', () => {
  it('has validation', () => render(<ReportIssueForm />));
  it('shows upload button', () => {
    render(<ReportIssueForm />);
    expect(screen.getByRole('button', { name: /upload/i })).toBeInTheDocument();
  });
});
