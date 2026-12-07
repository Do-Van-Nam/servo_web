import { cva, type VariantProps } from 'class-variance-authority';
import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

const fillVariants = cva(
  'h-full rounded-pill transition-[width] duration-[var(--sv-duration-bar)] ease-standard',
  {
    variants: {
      tone: {
        accent: 'bg-accent',
        success: 'bg-success-solid',
        warning: 'bg-warning-solid',
        danger: 'bg-danger-solid',
        free: 'bg-table-free',
        serving: 'bg-table-serving',
        billing: 'bg-table-billing',
      },
    },
    defaultVariants: { tone: 'accent' },
  },
);

export interface ProgressBarProps extends VariantProps<typeof fillVariants> {
  /** 0–100 (clamped). */
  value: number;
  label: string;
  className?: string;
}

/** 8px horizontal bar (table status, category / payment shares). */
export function ProgressBar({ value, label, tone, className }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn('h-2 overflow-hidden rounded-pill bg-surface-2', className)}
    >
      <div className={fillVariants({ tone })} style={{ width: `${pct}%` }} />
    </div>
  );
}

export interface BarDatum {
  key: string;
  /** Axis label under the bar (may be empty to thin out labels). */
  label: string;
  value: number;
  /** Text above the bar (dashboard shows values, reports do not). */
  valueLabel?: string;
}

export interface BarChartProps {
  data: readonly BarDatum[];
  /** Accessible summary, e.g. "Doanh thu theo giờ". */
  label: string;
  /** Fraction of the plot height used by the tallest bar (design: .78 / .88). */
  maxFill?: number;
  size?: 'md' | 'lg';
  dense?: boolean;
  /** Formats values for the screen-reader table. */
  formatValue?: (value: number) => string;
  className?: string;
}

/** CSS column chart (D43): accent bars, tallest bar in accent-strong. */
export function BarChart({
  data,
  label,
  maxFill = 0.88,
  size = 'md',
  dense = false,
  formatValue = String,
  className,
}: BarChartProps) {
  const max = Math.max(0, ...data.map((d) => d.value));
  return (
    <figure className={cn('m-0', className)}>
      <div
        aria-hidden
        className={cn(
          'flex items-end',
          size === 'md' ? 'h-45' : 'h-55',
          dense ? 'gap-1' : 'gap-2.5',
        )}
      >
        {data.map((d) => {
          const height = max > 0 ? (d.value / max) * 100 * maxFill : 0;
          const top = max > 0 && d.value === max;
          return (
            <div
              key={d.key}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
            >
              {d.valueLabel !== undefined ? (
                <div className="text-micro font-bold text-secondary">{d.valueLabel}</div>
              ) : null}
              <div
                className={cn(
                  'w-full transition-[height] duration-[var(--sv-duration-bar)] ease-standard',
                  size === 'md' ? 'rounded-t-sm rounded-b-2xs' : 'rounded-t-xs rounded-b-3xs',
                  top ? 'bg-accent-strong' : 'bg-accent',
                )}
                style={{ height: `${height}%` }}
              />
              <div className="h-3.5 whitespace-nowrap text-micro text-secondary">{d.label}</div>
            </div>
          );
        })}
      </div>
      <figcaption className="sr-only">
        {label}: {data.map((d) => `${d.label || d.key} ${formatValue(d.value)}`).join(', ')}
      </figcaption>
    </figure>
  );
}

const deltaTone = cva('text-caption font-semibold', {
  variants: {
    tone: {
      success: 'text-success',
      danger: 'text-danger',
      accent: 'text-accent-text',
      muted: 'text-secondary',
    },
  },
  defaultVariants: { tone: 'muted' },
});

export interface StatCardProps extends VariantProps<typeof deltaTone> {
  label: ReactNode;
  value: ReactNode;
  delta?: ReactNode;
  className?: string;
}

/** KPI tile: uppercase caption, 28px / 800 value, coloured delta line. */
export function StatCard({ label, value, delta, tone, className }: StatCardProps) {
  return (
    <div className={cn('flex flex-col gap-2 rounded-panel bg-surface-1 px-5 py-4.5', className)}>
      <div className="text-caption font-semibold uppercase tracking-label text-secondary">
        {label}
      </div>
      <div className="text-h3 tabular">{value}</div>
      {delta ? <div className={deltaTone({ tone })}>{delta}</div> : null}
    </div>
  );
}
