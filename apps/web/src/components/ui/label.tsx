import { Label as LabelPrimitive } from 'radix-ui';
import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** Uppercase field label (13px / 600 / +0.06em) used by every form in the design. */
export const labelClass = 'text-label font-semibold uppercase tracking-label text-secondary';

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root className={cn(labelClass, className)} {...props} />;
}

/** Same style for a non-label heading of a field group (e.g. chip rows). */
export function FieldHeading({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(labelClass, className)} {...props} />;
}
