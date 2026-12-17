import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import {
  Modal,
  ModalBody,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/modal';

function ModalShowcase() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open confirm dialog
      </button>
      <button type="button">Outside action</button>
      <Modal open={open} onOpenChange={setOpen}>
        <ModalContent>
          <ModalHeader>
            <div>
              <ModalTitle>Confirm route change</ModalTitle>
              <ModalDescription>Move this ticket to another department.</ModalDescription>
            </div>
            <ModalClose aria-label="Close confirm dialog" />
          </ModalHeader>
          <ModalBody>Dialog body content</ModalBody>
          <ModalFooter>
            <button type="button" onClick={() => setOpen(false)}>
              Keep ticket
            </button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}

function SheetShowcase() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open navigation drawer
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left">
          <SheetTitle>Portal navigation</SheetTitle>
          <SheetDescription>Browse every campus workspace.</SheetDescription>
          <ModalClose aria-label="Close navigation drawer" />
        </SheetContent>
      </Sheet>
    </div>
  );
}

function PopoverShowcase() {
  return (
    <Popover>
      <PopoverTrigger>Notifications menu</PopoverTrigger>
      <PopoverContent>
        <p>Unread campus alerts</p>
      </PopoverContent>
    </Popover>
  );
}

describe('Shared overlay primitives (Base UI)', () => {
  it('opens Modal with dialog semantics, moves focus inside, and restores focus on close', async () => {
    render(<ModalShowcase />);
    const trigger = screen.getByRole('button', { name: 'Open confirm dialog' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    trigger.focus();
    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: 'Confirm route change' });
    expect(dialog).toHaveAccessibleDescription('Move this ticket to another department.');
    expect(screen.getByText('Dialog body content')).toBeInTheDocument();

    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Close confirm dialog' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(trigger);
    });
  });

  it('closes Modal on Escape and via footer action without trapping focus', async () => {
    render(<ModalShowcase />);
    const trigger = screen.getByRole('button', { name: 'Open confirm dialog' });

    trigger.focus();
    fireEvent.click(trigger);
    await screen.findByRole('dialog', { name: 'Confirm route change' });

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(trigger);
    });

    fireEvent.click(trigger);
    await screen.findByRole('dialog', { name: 'Confirm route change' });
    fireEvent.click(screen.getByRole('button', { name: 'Keep ticket' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('renders edge Sheet as an accessible dialog and closes with its close button', async () => {
    render(<SheetShowcase />);
    const trigger = screen.getByRole('button', { name: 'Open navigation drawer' });

    fireEvent.click(trigger);

    const sheet = await screen.findByRole('dialog', { name: 'Portal navigation' });
    expect(sheet).toHaveAccessibleDescription('Browse every campus workspace.');

    fireEvent.click(screen.getByRole('button', { name: 'Close navigation drawer' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('opens Popover on click, tracks aria-expanded, and dismisses on Escape', async () => {
    render(<PopoverShowcase />);
    const trigger = screen.getByRole('button', { name: 'Notifications menu' });

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Unread campus alerts')).not.toBeInTheDocument();

    fireEvent.click(trigger);

    expect(await screen.findByText('Unread campus alerts')).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByText('Unread campus alerts')).not.toBeInTheDocument();
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});
