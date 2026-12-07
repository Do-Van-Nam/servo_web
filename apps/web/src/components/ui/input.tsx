import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** Shared field look: surface-2 fill, 1.5px surface-3 border, 16px radius. */
export const fieldClass = cn(
  'w-full min-w-0 rounded-field border-[1.5px] border-surface-3 bg-surface-2 px-4 py-3.75 text-body text-primary',
  'outline-none transition-colors duration-150',
  'focus-visible:border-accent-strong focus-visible:outline-none',
  'aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-60',
);

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return <input type={type} data-slot="input" className={cn(fieldClass, className)} {...props} />;
}

export function Textarea({ className, rows = 2, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={rows}
      data-slot="textarea"
      className={cn(fieldClass, 'resize-y', className)}
      {...props}
    />
  );
}
