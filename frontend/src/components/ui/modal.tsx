'use client';

import * as React from 'react';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Shared overlay primitives built on Base UI.
 *
 * Base UI handles the hard parts consistently for every overlay:
 * - focus trapping + focus restoration
 * - Escape / backdrop dismissal
 * - body scroll locking (modal dialogs)
 * - enter/exit animation state via `data-open` / `data-closed`
 *
 * Use `Modal` for centered dialogs, `Sheet` for edge drawers / mobile
 * bottom sheets, and `Popover` for anchored dropdown panels.
 */

const MODAL_MOTION =
  'duration-200 ease-[var(--ease-fluent)] motion-reduce:animate-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95';

const MODAL_SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
} as const;

const SHEET_SIZES = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-xl',
  '2xl': 'sm:max-w-2xl',
  '3xl': 'sm:max-w-3xl',
} as const;

export type ModalSize = keyof typeof MODAL_SIZES;
export type ModalVariant = 'center' | 'responsive-sheet' | 'lightbox' | 'bare';

type OverlaySize = ModalSize;

const VARIANT_CLASSES: Record<Exclude<ModalVariant, 'bare'>, string> = {
  center:
    'acrylic-surface fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-[24px] p-5 outline-none',
  'responsive-sheet':
    'fixed inset-x-0 bottom-0 top-10 z-50 flex flex-col overflow-hidden rounded-t-[24px] border border-border bg-card shadow-2xl outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[88vh] sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[24px]',
  lightbox: 'fixed inset-0 z-50 flex items-center justify-center p-4 outline-none',
};

export function Modal(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root {...props} />;
}

export interface ModalContentProps
  extends Omit<React.ComponentProps<typeof DialogPrimitive.Popup>, 'className'> {
  className?: string;
  size?: OverlaySize;
  variant?: ModalVariant;
  backdropClassName?: string;
}

export function ModalContent({
  className,
  size = 'md',
  variant = 'center',
  backdropClassName,
  children,
  ...props
}: ModalContentProps) {
  const isLightbox = variant === 'lightbox';
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop
        className={cn(
          'fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] duration-150 motion-reduce:animate-none data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
          isLightbox && 'bg-black/80',
          backdropClassName,
        )}
      />
      <DialogPrimitive.Popup
        className={cn(
          'outline-none',
          isLightbox
            ? 'motion-reduce:animate-none data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0'
            : MODAL_MOTION,
          variant === 'bare' ? null : VARIANT_CLASSES[variant],
          variant === 'center' && MODAL_SIZES[size],
          variant === 'responsive-sheet' && SHEET_SIZES[size],
          isLightbox && size === '3xl' && 'max-w-3xl',
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

export function ModalClose({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return (
    <DialogPrimitive.Close
      type="button"
      className={cn(
        'touch-icon inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      {...props}
    >
      {children ?? <X className="h-4 w-4" aria-hidden="true" />}
    </DialogPrimitive.Close>
  );
}

export function ModalHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 border-b border-border px-5 py-4',
        className,
      )}
      {...props}
    />
  );
}

export function ModalBody({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('min-h-0 flex-1 overflow-y-auto', className)} {...props} />;
}

export function ModalFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-end gap-2 border-t border-border px-5 py-3',
        className,
      )}
      {...props}
    />
  );
}

export function ModalTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn('text-[15px] font-semibold tracking-tight text-foreground', className)}
      {...props}
    />
  );
}

export function ModalDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('mt-0.5 text-[12px] text-muted-foreground', className)}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Sheet                                                                      */
/* -------------------------------------------------------------------------- */

export type SheetSide = 'left' | 'right' | 'bottom';

const SHEET_POSITION_CLASSES: Record<SheetSide, string> = {
  left: 'fixed inset-y-0 left-0 z-50 flex h-full w-80 max-w-[85vw] flex-col border-r border-border bg-popover shadow-2xl outline-none duration-200 ease-[var(--ease-fluent)] motion-reduce:animate-none data-open:animate-in data-open:slide-in-from-left data-closed:animate-out data-closed:slide-out-to-left',
  right:
    'fixed inset-y-0 right-0 z-50 flex h-full w-80 max-w-[85vw] flex-col border-l border-border bg-popover shadow-2xl outline-none duration-200 ease-[var(--ease-fluent)] motion-reduce:animate-none data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right',
  bottom:
    'fixed inset-x-0 bottom-0 z-50 flex max-h-[88vh] flex-col overflow-hidden rounded-t-2xl border-t border-border bg-card shadow-2xl outline-none duration-200 ease-[var(--ease-fluent)] motion-reduce:animate-none data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:slide-out-to-bottom',
};

export function Sheet(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root {...props} />;
}

export interface SheetContentProps
  extends Omit<React.ComponentProps<typeof DialogPrimitive.Popup>, 'className'> {
  className?: string;
  side?: SheetSide;
  backdropClassName?: string;
}

export function SheetContent({
  className,
  side = 'right',
  backdropClassName,
  children,
  ...props
}: SheetContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop
        className={cn(
          'fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] duration-150 motion-reduce:animate-none data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
          backdropClassName,
        )}
      />
      <DialogPrimitive.Popup
        className={cn(SHEET_POSITION_CLASSES[side], className)}
        {...props}
      >
        {children}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

export function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn('text-[15px] font-semibold tracking-tight text-foreground', className)}
      {...props}
    />
  );
}

export function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('mt-0.5 text-[12px] text-muted-foreground', className)}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Popover                                                                    */
/* -------------------------------------------------------------------------- */

export function Popover(props: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root {...props} />;
}

export function PopoverTrigger(props: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger {...props} />;
}

export function PopoverClose(props: React.ComponentProps<typeof PopoverPrimitive.Close>) {
  return <PopoverPrimitive.Close {...props} />;
}

export interface PopoverContentProps
  extends Omit<React.ComponentProps<typeof PopoverPrimitive.Popup>, 'className'> {
  className?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  alignOffset?: number;
  positionerClassName?: string;
}

export function PopoverContent({
  className,
  side = 'bottom',
  align = 'end',
  sideOffset = 8,
  alignOffset,
  positionerClassName,
  children,
  ...props
}: PopoverContentProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        className={cn('z-50 outline-none', positionerClassName)}
      >
        <PopoverPrimitive.Popup
          className={cn(
            'acrylic-surface rounded-[20px] outline-none duration-150 ease-[var(--ease-fluent)] motion-reduce:animate-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
            className,
          )}
          {...props}
        >
          {children}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}
