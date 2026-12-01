import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AdminBulkTriageBar } from '@/features/issues/components/AdminBulkTriageBar';

const DEPARTMENTS = [
  { id: 'dept-elec', name: 'Electrical', isOperational: true },
  { id: 'dept-plumb', name: 'Plumbing', isOperational: true },
  { id: 'dept-ops', name: 'Operations', isOperational: false },
];

describe('AdminBulkTriageBar', () => {
  it('renders nothing when no tickets are selected', () => {
    const { container } = render(
      <AdminBulkTriageBar
        selectedCount={0}
        departments={DEPARTMENTS}
        onBulkRoute={vi.fn()}
        onBulkPriority={vi.fn()}
        onClearSelection={vi.fn()}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('filters out non-operational departments and dispatches route, priority, and clear callbacks', () => {
    const onBulkRoute = vi.fn();
    const onBulkPriority = vi.fn();
    const onClearSelection = vi.fn();

    render(
      <AdminBulkTriageBar
        selectedCount={3}
        departments={DEPARTMENTS}
        onBulkRoute={onBulkRoute}
        onBulkPriority={onBulkPriority}
        onClearSelection={onClearSelection}
      />
    );

    expect(screen.getByText('3 selected')).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Operations' })).not.toBeInTheDocument();

    const routeBtn = screen.getByRole('button', { name: /Route Selected/i });
    expect(routeBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Bulk route department'), {
      target: { value: 'dept-elec' },
    });
    expect(routeBtn).not.toBeDisabled();
    fireEvent.click(routeBtn);
    expect(onBulkRoute).toHaveBeenCalledWith('dept-elec');

    fireEvent.change(screen.getByLabelText('Bulk priority'), {
      target: { value: 'CRITICAL' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Set Priority/i }));
    expect(onBulkPriority).toHaveBeenCalledWith('CRITICAL');

    fireEvent.click(screen.getByRole('button', { name: /Clear/i }));
    expect(onClearSelection).toHaveBeenCalledTimes(1);
  });

  it('supports bulk unassign and bulk status updates when handlers are provided', () => {
    const onBulkUnassign = vi.fn();
    const onBulkStatus = vi.fn();

    render(
      <AdminBulkTriageBar
        selectedCount={2}
        departments={DEPARTMENTS}
        onBulkRoute={vi.fn()}
        onBulkUnassign={onBulkUnassign}
        onBulkPriority={vi.fn()}
        onBulkStatus={onBulkStatus}
        onClearSelection={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Bulk route department'), {
      target: { value: '__UNASSIGN__' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Unassign Selected/i }));
    expect(onBulkUnassign).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Bulk status'), {
      target: { value: 'REJECTED' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Set Status/i }));
    expect(onBulkStatus).toHaveBeenCalledWith('REJECTED');
  });
});
