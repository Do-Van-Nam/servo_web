'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { ToggleGroup } from 'radix-ui';
import { type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const chipVariants = cva(
  'focus-ring whitespace-nowrap rounded-pill border-0 font-semibold transition-colors duration-150',
  {
    variants: {
      size: {
        sm: 'px-3 py-2 text-label',
        md: 'px-4 py-2.5 text-ui',
        lg: 'px-4.5 py-2.75 text-body-sm',
        xl: 'px-4.5 py-3.5 text-body-sm',
      },
      tone: {
        accent:
          'bg-surface-2 text-secondary data-[state=on]:bg-accent data-[state=on]:text-on-accent',
        note: 'bg-surface-3 text-secondary data-[state=on]:bg-note data-[state=on]:text-on-note',
      },
    },
    defaultVariants: { size: 'lg', tone: 'accent' },
  },
);

export interface ChipOption<T extends string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
}

type ChipsBase<T extends string> = VariantProps<typeof chipVariants> & {
  options: readonly ChipOption<T>[];
  label: string;
  className?: string;
  /** Horizontal scroll row (menu categories) instead of wrapping. */
  scroll?: boolean;
};

export type ChoiceChipsProps<T extends string> = ChipsBase<T> &
  (
    | { multiple?: false; value: T; onValueChange: (value: T) => void }
    | { multiple: true; value: readonly T[]; onValueChange: (value: T[]) => void }
  );

/**
 * Chips row: single choice (categories, zones, role/shift in forms) or multiple
 * (quick kitchen notes, `tone="note"`). Arrow keys move focus, Space/Enter toggles.
 */
export function ChoiceChips<T extends string>(props: ChoiceChipsProps<T>) {
  const { options, label, size, tone, className, scroll = false } = props;
  const rowClass = cn(
    'flex gap-2',
    scroll ? 'overflow-x-auto no-scrollbar pb-1' : 'flex-wrap',
    size === 'sm' && 'gap-1.5',
    className,
  );
  const items = options.map((option) => (
    <ToggleGroup.Item
      key={option.value}
      value={option.value}
      disabled={option.disabled}
      className={chipVariants({ size, tone })}
    >
      {option.label}
    </ToggleGroup.Item>
  ));

  if (props.multiple) {
    return (
      <ToggleGroup.Root
        type="multiple"
        value={[...props.value]}
        onValueChange={(next) => {
          props.onValueChange(next as T[]);
        }}
        aria-label={label}
        className={rowClass}
      >
        {items}
      </ToggleGroup.Root>
    );
  }
  return (
    <ToggleGroup.Root
      type="single"
      value={props.value}
      onValueChange={(next) => {
        if (next) props.onValueChange(next as T);
      }}
      aria-label={label}
      className={rowClass}
    >
      {items}
    </ToggleGroup.Root>
  );
}

/** Standalone toggle chip (e.g. a filter). */
export function Chip({
  active,
  className,
  size,
  tone,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof chipVariants> & { active: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      data-state={active ? 'on' : 'off'}
      className={cn(chipVariants({ size, tone }), className)}
      {...props}
    />
  );
}
