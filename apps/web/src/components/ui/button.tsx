import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { Spinner } from './spinner';

/**
 * Buttons from the design: pill shaped, bold label, no border except `outline`.
 * Disabled primary actions turn `surface-3` / `secondary` like the prototype's checkout CTA.
 */
export const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill border-0 font-bold',
    'transition-[background-color,color,opacity,transform] duration-150 ease-standard',
    'focus-ring active:scale-[0.98] select-none',
    'disabled:pointer-events-none aria-disabled:pointer-events-none',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-inverse text-on-inverse disabled:bg-surface-3 disabled:text-secondary aria-disabled:bg-surface-3 aria-disabled:text-secondary',
        secondary: 'bg-surface-2 text-primary disabled:opacity-60',
        accent: 'bg-accent text-on-accent disabled:opacity-60',
        'accent-soft': 'bg-accent-soft text-accent-text disabled:opacity-60',
        outline: 'border-[1.5px] border-surface-3 bg-transparent text-primary disabled:opacity-60',
        danger: 'bg-danger-soft text-danger disabled:opacity-60',
        ghost: 'bg-transparent text-secondary hover:bg-surface-2 hover:text-primary',
        link: 'h-auto rounded-none bg-transparent px-0! text-accent-text hover:text-primary hover:underline',
      },
      size: {
        sm: 'px-3.5 py-2.25 text-label font-semibold',
        md: 'px-5 py-3.25 text-body-sm',
        lg: 'px-6.5 py-4 text-body',
        block: 'w-full px-6 py-4.25 text-body',
        icon: 'size-11 p-0 text-section',
        'icon-sm': 'size-9 p-0 text-body-lg',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a `Link`) with button styles. */
  asChild?: boolean;
  /** Shows a spinner, disables the button and sets `aria-busy`. */
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...(asChild ? {} : { type: type ?? 'button', disabled: disabled ?? loading })}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? <Spinner /> : null}
          {children}
        </>
      )}
    </Comp>
  );
}
