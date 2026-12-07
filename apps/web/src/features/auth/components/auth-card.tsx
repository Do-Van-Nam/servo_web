import { type ReactNode } from 'react';

export interface AuthCardProps {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Centered auth card: surface-1, 28px radius, generous padding (design language of /book). */
export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="flex w-full max-w-form flex-col gap-6 rounded-sheet bg-surface-1 p-6 shadow-float animate-sw-pop sm:p-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-h2">{title}</h1>
        {subtitle ? <p className="m-0 text-body text-secondary">{subtitle}</p> : null}
      </div>
      {children}
      {footer ? <div className="text-ui text-secondary">{footer}</div> : null}
    </div>
  );
}

/** Form-level error / success banner announced to screen readers. */
export function FormBanner({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error'
          ? 'rounded-field bg-danger-soft px-4 py-3 text-ui font-semibold text-danger'
          : 'rounded-field bg-success-soft px-4 py-3 text-ui font-semibold text-success'
      }
    >
      {children}
    </div>
  );
}
