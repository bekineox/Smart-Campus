import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CommentForm } from '@/features/issues/components/detail/CommentForm';
import { CommentItem } from '@/features/issues/components/detail/CommentItem';
import { IssueActions } from '@/features/issues/components/detail/IssueActions';
import { formatDiagnosticWorkLog } from '@/features/issues/utils/canned-updates';

describe('Canned Field Updates & Pre-Verification Checklist', () => {
  it('CommentForm sends public and internal 1-tap quick replies and hides them from students', () => {
    const onSendComment = vi.fn();

    const { rerender } = render(
      <CommentForm
        permissions={{ canComment: true, canViewInternalNotes: true }}
        onSendComment={onSendComment}
      />
    );

    // 1-tap public preset sends immediately
    fireEvent.click(screen.getByRole('button', { name: 'Technician en route' }));
    expect(onSendComment).toHaveBeenCalledWith(
      'A technician is currently en route to inspect this issue.',
      null,
      false
    );

    // Switch to Internal Note tab -> shows internal crew presets
    fireEvent.click(screen.getByRole('button', { name: /Internal Note/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Isolated supply' }));
    expect(onSendComment).toHaveBeenCalledWith(
      'Isolated local power/water supply for safe diagnostics.',
      null,
      true
    );

    // Toggle to Insert-to-edit mode
    fireEvent.click(screen.getByRole('switch'));
    fireEvent.click(screen.getByRole('button', { name: 'Spares from store' }));
    expect(onSendComment).toHaveBeenCalledTimes(2);
    expect(
      (screen.getByRole('textbox') as HTMLTextAreaElement).value
    ).toContain('maintenance store');

    // Students do not see staff quick-reply presets
    rerender(
      <CommentForm
        permissions={{ canComment: true, canViewInternalNotes: false }}
        onSendComment={onSendComment}
      />
    );
    expect(screen.queryByText('Public Quick Updates')).not.toBeInTheDocument();
  });

  it('IssueActions opens Pre-Verification Completion Summary when transitioning IN_PROGRESS -> VERIFICATION', () => {
    const onStatusChange = vi.fn();
    render(
      <IssueActions
        status="IN_PROGRESS"
        permissions={{ canChangeStatus: true }}
        hasPhoto={true}
        onStatusChange={onStatusChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Mark as verification/i }));
    expect(
      screen.getByText('Pre-Verification Completion Summary')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tripped breaker / overload' }));
    fireEvent.change(screen.getByLabelText(/Action Taken/i), {
      target: { value: 'Replaced 20A breaker' },
    });
    fireEvent.change(screen.getByLabelText(/Parts Used/i), {
      target: { value: '1x 20A Breaker' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /Save Summary & Mark Verification/i })
    );

    expect(onStatusChange).toHaveBeenCalledWith('VERIFICATION', {
      rootCause: 'Tripped breaker / overload',
      actionTaken: 'Replaced 20A breaker',
      partsUsed: '1x 20A Breaker',
      safetyTested: true,
    });
  });

  it('CommentItem renders [Completion Diagnostic] comments as structured diagnostic cards', () => {
    const content = formatDiagnosticWorkLog({
      rootCause: 'Worn seal / gasket',
      actionTaken: 'Replaced seal and tested pressure',
      partsUsed: '15mm gasket',
      safetyTested: true,
    });

    render(
      <CommentItem
        comment={{
          id: 'c-1',
          content,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          authorId: 'tech-1',
          isInternal: true,
          author: {
            id: 'tech-1',
            name: 'Alex Tech',
            email: 'alex@university.edu',
            role: 'STAFF',
          },
        }}
        permissions={{ canComment: true, canViewInternalNotes: true }}
        setLightboxUrl={vi.fn()}
      />
    );

    expect(screen.getByText('Completion Diagnostic Log')).toBeInTheDocument();
    expect(screen.getByText('Safety Tested')).toBeInTheDocument();
    expect(screen.getByText(/Worn seal \/ gasket/)).toBeInTheDocument();
    expect(screen.getByText(/Replaced seal and tested pressure/)).toBeInTheDocument();
  });

  it('IssueActions allows rejecting ASSIGNED/IN_PROGRESS tickets with confirmation & reason and hides it when canReject is false', () => {
    const onStatusChange = vi.fn();
    const { rerender } = render(
      <IssueActions
        status="ASSIGNED"
        permissions={{ canChangeStatus: true, canReject: true }}
        onStatusChange={onStatusChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Reject Ticket/i }));
    expect(screen.getByText(/Reject & Close Ticket/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Duplicate report' }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Rejection/i }));

    expect(onStatusChange).toHaveBeenCalledWith('REJECTED', null, 'Duplicate report');

    rerender(
      <IssueActions
        status="IN_PROGRESS"
        permissions={{ canChangeStatus: true, canReject: false }}
        hasPhoto={true}
        onStatusChange={onStatusChange}
      />
    );

    expect(screen.getByRole('button', { name: /Mark as verification/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reject Ticket/i })).not.toBeInTheDocument();
  });

  it('IssueActions exposes SLA Escalation panel for managers/admins and submits optional note', () => {
    const onEscalate = vi.fn();
    render(
      <IssueActions
        status="IN_PROGRESS"
        permissions={{ canChangeStatus: true, canReject: true, canEscalate: true }}
        escalationCount={1}
        onEscalate={onEscalate}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Escalate SLA & Priority/i }));
    fireEvent.change(screen.getByLabelText(/Escalation Note/i), {
      target: { value: 'Due soon — needs urgent backup' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Escalation/i }));

    expect(onEscalate).toHaveBeenCalledWith('Due soon — needs urgent backup');
  });
});
