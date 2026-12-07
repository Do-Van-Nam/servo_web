import { cn } from '@/lib/utils';

export type StepState = 'done' | 'current' | 'todo';

export interface StepItem {
  label: string;
  /** Time stamp or "—". */
  sub: string;
  state: StepState;
}

/** Order tracking progress (4 steps): bar + numbered dot, ✓ when done. */
export function Stepper({
  steps,
  label,
  className,
}: {
  steps: readonly StepItem[];
  label: string;
  className?: string;
}) {
  return (
    <ol aria-label={label} className={cn('m-0 grid list-none gap-2.5 p-0 grid-fit-35', className)}>
      {steps.map((step, i) => (
        <li
          key={step.label}
          aria-current={step.state === 'current' ? 'step' : undefined}
          data-state={step.state}
          className="flex flex-col gap-2.5"
        >
          <div
            className={cn(
              'h-1.5 rounded-pill transition-colors duration-[var(--sv-duration-bar)]',
              step.state === 'done' && 'bg-success-solid',
              step.state === 'current' && 'bg-accent',
              step.state === 'todo' && 'bg-surface-2',
            )}
          />
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden
              className={cn(
                'flex size-7.5 shrink-0 items-center justify-center rounded-pill text-label font-extrabold transition-colors duration-[var(--sv-duration-bar)]',
                step.state === 'done' && 'bg-success-solid text-on-success',
                step.state === 'current' && 'bg-accent text-on-accent',
                step.state === 'todo' && 'bg-surface-2 text-secondary',
              )}
            >
              {step.state === 'done' ? '✓' : i + 1}
            </div>
            <div className="flex flex-col gap-0.5">
              <div
                className={cn(
                  'text-ui font-bold',
                  step.state === 'todo' ? 'text-secondary' : 'text-primary',
                )}
              >
                {step.label}
              </div>
              <div className="text-caption text-secondary">{step.sub}</div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
