import { cva, type VariantProps } from 'class-variance-authority';
import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const cardVariants = cva('bg-surface-1', {
  variants: {
    radius: {
      sheet: 'rounded-sheet',
      card: 'rounded-card',
      panel: 'rounded-panel',
      row: 'rounded-row',
    },
    padding: { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6', xl: 'p-8' },
  },
  defaultVariants: { radius: 'card', padding: 'md' },
});

/** Surface-1 card. Design radii: 28 (sheet/forms), 22 (cards), 20 (stat tiles), 18 (rows). */
export function Card({
  className,
  radius,
  padding,
  ...props
}: ComponentProps<'div'> & VariantProps<typeof cardVariants>) {
  return (
    <div data-slot="card" className={cn(cardVariants({ radius, padding }), className)} {...props} />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex items-baseline justify-between gap-3', className)} {...props} />;
}

/** 17px / 700 section title inside cards. */
export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('m-0 text-body-md font-bold', className)} {...props} />;
}

export function CardMeta({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('text-caption text-secondary', className)} {...props} />;
}

export function Divider({ className }: { className?: string }) {
  return <div role="separator" className={cn('h-px w-full bg-surface-3', className)} />;
}
