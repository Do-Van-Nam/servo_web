'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { ToggleGroup } from 'radix-ui';
import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

const trackVariants = cva('inline-flex gap-0.5 rounded-pill p-0.75', {
  variants: {
    surface: { 1: 'bg-surface-1', 2: 'bg-surface-2' },
    fill: { true: 'flex w-full', false: 'max-w-full overflow-x-auto no-scrollbar' },
  },
  defaultVariants: { surface: 1, fill: false },
});

const itemVariants = cva(
  'focus-ring whitespace-nowrap rounded-pill border-0 bg-transparent text-secondary transition-colors duration-150',
  {
    variants: {
      size: {
        xs: 'px-2.75 py-1.75 text-caption font-bold',
        sm: 'px-4 py-2.5 text-ui font-semibold',
        md: 'p-3 text-body-sm font-semibold',
      },
      tone: {
        inverse: 'data-[state=on]:bg-inverse data-[state=on]:text-on-inverse',
        accent: 'data-[state=on]:bg-accent data-[state=on]:text-on-accent',
        surface: 'data-[state=on]:bg-surface-2 data-[state=on]:text-primary',
      },
      fill: { true: 'flex-1', false: '' },
    },
    defaultVariants: { size: 'xs', tone: 'inverse', fill: false },
  },
);

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
}

export interface SegmentedProps<T extends string>
  extends VariantProps<typeof trackVariants>, Omit<VariantProps<typeof itemVariants>, 'fill'> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** Accessible name of the group. */
  label: string;
  className?: string;
}

/**
 * Pill segmented control (theme/lang switch, fulfilment, report range, QR tabs).
 * Radix ToggleGroup gives roving focus with arrow keys; an empty selection is ignored.
 */
export function Segmented<T extends string>({
  options,
  value,
  onValueChange,
  label,
  size,
  tone,
  surface,
  fill,
  className,
}: SegmentedProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => {
        if (next) onValueChange(next as T);
      }}
      aria-label={label}
      className={cn(trackVariants({ surface, fill }), className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className={itemVariants({ size, tone, fill })}
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
