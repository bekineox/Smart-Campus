import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IssueComments } from '@/features/issues/components/detail/IssueComments';
import type { CommentItem, SystemEvent } from '@/features/issues/components/detail/types';

describe('IssueComments professional chat UI/UX', () => {
  const now = new Date().toISOString();

  const comments: CommentItem[] = [
    {
      id: 'c-1',
      content: 'Hi @Alex, our technician is inspecting the breaker now.',
      imageUrl: 'https://example.com/photo.jpg',
      createdAt: now,
      updatedAt: now,
      authorId: 'staff-1',
      isInternal: false,
      author: { id: 'staff-1', name: 'Jordan Lee', email: 'j@campus.edu', role: 'STAFF' },
    },
    {
      id: 'c-2',
      content: 'Internal handoff: spare 20A breaker in Room B1.',
      createdAt: now,
      updatedAt: now,
      authorId: 'admin-1',
      isInternal: true,
      author: { id: 'admin-1', name: 'Sam Admin', email: 'a@campus.edu', role: 'ADMIN' },
    },
    {
      id: 'c-3',
      content: 'Thanks, lights just turned back on!',
      createdAt: now,
      updatedAt: now,
      authorId: 'stu-1',
      isInternal: false,
      author: { id: 'stu-1', name: 'Maya Student', email: 'm@campus.edu', role: 'STUDENT' },
    },
  ];

  const systemEvents: SystemEvent[] = [
    {
      id: 'sys-1',
      createdAt: now,
      icon: 'status',
      message: 'Status changed from ASSIGNED to IN_PROGRESS',
      subtext: 'Jordan Lee',
    },
  ];

  it('hides internal notes and staff controls from student viewers and renders day dividers', () => {
    render(
      <IssueComments
        comments={comments}
        systemEvents={systemEvents}
        permissions={{ canComment: true, canViewInternalNotes: false }}
        currentUserId="stu-1"
      />
    );

    expect(screen.getByText('Activity & Discussion')).toBeInTheDocument();
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('Status changed from ASSIGNED to IN_PROGRESS')).toBeInTheDocument();
    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument();
    expect(screen.queryByText(/spare 20A breaker/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Internal/i })).not.toBeInTheDocument();
  });

  it('supports inline two-step delete confirmation, lightbox Escape close, and Enter submit', () => {
    const onDeleteComment = vi.fn();
    const onSendComment = vi.fn();

    render(
      <IssueComments
        comments={comments}
        systemEvents={systemEvents}
        permissions={{ canComment: true, canViewInternalNotes: true }}
        currentUserId="stu-1"
        onDeleteComment={onDeleteComment}
        onSendComment={onSendComment}
      />
    );

    // Filter to internal notes only
    fireEvent.click(screen.getByRole('tab', { name: /Internal/i }));
    expect(screen.getByText(/spare 20A breaker/i)).toBeInTheDocument();
    expect(screen.queryByText(/lights just turned back on/i)).not.toBeInTheDocument();

    // Switch back to All and test inline delete confirmation on own comment
    fireEvent.click(screen.getByRole('tab', { name: /All/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete comment' }));
    expect(onDeleteComment).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onDeleteComment).toHaveBeenCalledWith('c-3');

    // Open image lightbox and close with Escape
    fireEvent.click(screen.getByRole('button', { name: 'View attached image full size' }));
    expect(screen.getByRole('dialog', { name: 'Image attachment preview' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Image attachment preview' })).not.toBeInTheDocument();

    // Toggle Quick Replies drawer closed then open, and submit custom message on Enter
    expect(screen.getByText(/Public Quick Updates/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Quick Replies/i }));
    expect(screen.queryByText(/Public Quick Updates/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Quick Replies/i }));
    expect(screen.getByText(/Public Quick Updates/i)).toBeInTheDocument();

    const textarea = screen.getByLabelText(/Write a public update/i);
    fireEvent.change(textarea, { target: { value: 'Checking panel voltage now' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    expect(onSendComment).toHaveBeenCalledWith('Checking panel voltage now', null, false);
  });

  it('opens @mention autocomplete on @, inserts selected handle, renders typing indicator, and shows comment errors', () => {
    const onTyping = vi.fn();

    render(
      <IssueComments
        comments={comments}
        systemEvents={systemEvents}
        permissions={{ canComment: true, canViewInternalNotes: false }}
        currentUserId="stu-1"
        typingUsers={[{ userId: 'staff-1', userName: 'Jordan Lee' }]}
        commentError="Failed to send comment"
        onTyping={onTyping}
        mentionCandidates={[
          { id: 'staff-1', name: 'Jordan Lee', handle: 'Jordan_Lee', role: 'STAFF' },
          { id: 'admin-1', name: 'Sam Admin', handle: 'Sam_Admin', role: 'ADMIN' },
        ]}
      />
    );

    expect(screen.getByText(/Jordan Lee is typing/i)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to send comment');

    const textarea = screen.getByLabelText(/Write a public update/i) as HTMLTextAreaElement;
    fireEvent.change(textarea, {
      target: { value: 'Hi @Jor', selectionStart: 7 },
    });

    expect(onTyping).toHaveBeenCalledWith({ isInternal: false, isTyping: true });
    const listbox = screen.getByRole('listbox', { name: 'Mention a participant' });
    expect(listbox).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('option', { name: /@Jordan_Lee/i }));
    expect(textarea.value).toBe('Hi @Jordan_Lee ');
  });

  it('supports editing own comment with (edited) indicator and cleans up removed pending upload', async () => {
    const onEditComment = vi.fn();
    const onRemoveUploadedImage = vi.fn();
    const onUploadImage = vi
      .fn()
      .mockResolvedValue('https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/temp.jpg');

    const editedComments: CommentItem[] = [
      {
        ...comments[2],
        updatedAt: new Date(new Date(now).getTime() + 60_000).toISOString(),
      },
    ];

    render(
      <IssueComments
        comments={editedComments}
        systemEvents={[]}
        permissions={{ canComment: true, canViewInternalNotes: false }}
        currentUserId="stu-1"
        onEditComment={onEditComment}
        onUploadImage={onUploadImage}
        onRemoveUploadedImage={onRemoveUploadedImage}
      />
    );

    expect(screen.getByText('(edited)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit comment' }));
    const editBox = screen.getByLabelText('Edit comment text');
    fireEvent.change(editBox, { target: { value: 'Updated: lights and fan both work!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onEditComment).toHaveBeenCalledWith(
      'c-3',
      'Updated: lights and fan both work!',
      undefined
    );

    // Upload a pending comment photo then remove it before sending
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['img'], 'test.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText('Photo ready')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onRemoveUploadedImage).toHaveBeenCalledWith(
      'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/temp.jpg'
    );
  });

  it('allows admin moderation delete on other users comments without allowing edit', () => {
    const onDeleteComment = vi.fn();

    render(
      <IssueComments
        comments={[comments[0]]}
        systemEvents={[]}
        permissions={{
          canComment: true,
          canViewInternalNotes: true,
          canDeleteAnyComment: true,
        }}
        currentUserId="admin-1"
        onEditComment={vi.fn()}
        onDeleteComment={onDeleteComment}
      />
    );

    expect(screen.queryByRole('button', { name: 'Edit comment' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Moderate delete comment' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onDeleteComment).toHaveBeenCalledWith('c-1');
  });
});
