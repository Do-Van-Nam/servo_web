import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const wrapVariants = cva('inline-flex items-center', {
  variants: {
    variant: {
      pill: 'gap-1 rounded-pill bg-surface-2 p-0.75',
      square: 'gap-1',
      sheet: 'gap-3',
      large: 'w-max gap-1.5 rounded-pill bg-surface-2 p-1',
    },
  },
  defaultVariants: { variant: 'pill' },
});

const buttonClass = cva(
  'focus-ring flex shrink-0 items-center justify-center border-0 font-bold disabled:cursor-not-allowed disabled:opacity-40',
  {
    variants: {
      variant: {
        pill: 'size-9 rounded-pill text-body-lg',
        square: 'size-10 rounded-tile text-body-lg',
        sheet: 'size-10.5 rounded-tile text-body-lg',
        large: 'size-11 rounded-pill text-section',
      },
      kind: { minus: 'bg-surface-3 text-primary', plus: 'bg-accent text-on-accent' },
    },
  },
);

const valueClass = cva('text-center font-extrabold tabular', {
  variants: {
    variant: {
      pill: 'min-w-6 text-body-sm',
      square: 'min-w-7 text-body',
      sheet: 'min-w-6 text-body',
      large: 'min-w-16 text-body-md',
    },
  },
});

export interface QuantityStepperProps extends VariantProps<typeof wrapVariants> {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Accessible name of the control, e.g. the dish name. */
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
  /** Visible value text (e.g. "2 khách"). Defaults to the number. */
  format?: (value: number) => string;
  className?: string;
}

/** − value ＋ control (cards, cart lines, QR sheet, party size). */
export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = 99,
  label,
  decreaseLabel,
  increaseLabel,
  format,
  variant,
  className,
}: QuantityStepperProps) {
  const v = variant ?? 'pill';
  return (
    <div role="group" aria-label={label} className={cn(wrapVariants({ variant }), className)}>
      <button
        type="button"
        aria-label={decreaseLabel}
        disabled={value <= min}
        onClick={() => {
          onChange(Math.max(min, value - 1));
        }}
        className={buttonClass({ variant: v, kind: 'minus' })}
      >
        −
      </button>
      <output aria-live="polite" className={valueClass({ variant: v })}>
        {format ? format(value) : value}
      </output>
      <button
        type="button"
        aria-label={increaseLabel}
        disabled={value >= max}
        onClick={() => {
          onChange(Math.min(max, value + 1));
        }}
        className={buttonClass({ variant: v, kind: 'plus' })}
      >
        ＋
      </button>
    </div>
  );
}
