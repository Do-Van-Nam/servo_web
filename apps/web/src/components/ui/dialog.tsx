'use client';

import { Dialog as DialogPrimitive } from 'radix-ui';
import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

function Overlay({ className, ...props }: ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      className={cn('fixed inset-0 z-40 bg-overlay', className)}
      {...props}
    />
  );
}

/**
 * Centered modal (admin add/edit forms): 500px max, surface-1, 28px radius, pop animation.
 * Focus is trapped and restored, Escape and overlay click close it.
 */
export function DialogContent({
  className,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <Overlay />
      <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center p-5">
        <DialogPrimitive.Content
          className={cn(
            'pointer-events-auto flex max-h-[88vh] w-full min-w-0 max-w-modal flex-col gap-4.5 overflow-auto rounded-sheet bg-surface-1 p-6 text-primary shadow-float outline-none animate-sw-pop',
            className,
          )}
          {...props}
        >
          {children}
        </DialogPrimitive.Content>
      </div>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title className={cn('m-0 text-sheet font-extrabold', className)} {...props} />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('m-0 text-body-sm text-secondary', className)}
      {...props}
    />
  );
}

/** Footer: secondary action (outline, flex 1) + primary action (flex 2), as in the design. */
export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'mt-1 flex gap-2.5 [&>*:first-child]:flex-1 [&>*:last-child]:flex-[2]',
        className,
      )}
      {...props}
    />
  );
}

/**
 * Bottom sheet (QR cart): slides up, 440px max, 28px top radius, grab handle.
 */
export function SheetContent({
  className,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <Overlay />
      <div className="pointer-events-none fixed inset-0 z-40 flex items-end justify-center">
        <DialogPrimitive.Content
          className={cn(
            'pointer-events-auto flex max-h-[82vh] w-full min-w-0 max-w-qr flex-col gap-3.5 overflow-auto rounded-t-sheet bg-surface-1 px-4.5 pt-2.5 pb-6 text-primary outline-none animate-sw-sheet',
            className,
          )}
          {...props}
        >
          <div aria-hidden className="mx-auto mb-1 h-1 w-10 shrink-0 rounded-pill bg-surface-3" />
          {children}
        </DialogPrimitive.Content>
      </div>
    </DialogPrimitive.Portal>
  );
}

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogTitle;
export const SheetDescription = DialogDescription;
