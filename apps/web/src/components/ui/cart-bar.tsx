import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface CartBarProps {
  count: number;
  label: ReactNode;
  amount: ReactNode;
  /** QR variant shows a second line ("Kiểm tra trước khi gửi bếp"). */
  sublabel?: ReactNode;
  variant?: 'pill' | 'block';
  /** Render as a link/button via a wrapper element; receives the content. */
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

/** Floating accent cart bar (menu page pill, QR full-width block). */
export function CartBar({
  count,
  label,
  amount,
  sublabel,
  variant = 'pill',
  onClick,
  className,
  ariaLabel,
}: CartBarProps) {
  const block = variant === 'block';
  return (
    <div
      className={cn(
        'pointer-events-none sticky z-10 flex justify-center',
        block ? 'bottom-4 px-3.5' : 'bottom-5',
        className,
      )}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={cn(
          'focus-ring pointer-events-auto flex items-center border-0 bg-accent text-left text-on-accent shadow-float animate-sw-pop',
          block
            ? 'w-full gap-3.5 rounded-card px-4.5 py-4'
            : 'gap-4 rounded-pill py-3.5 pr-4 pl-3.5',
        )}
      >
        <span className="flex size-8.5 shrink-0 items-center justify-center rounded-pill bg-accent-badge text-ui font-extrabold">
          {count}
        </span>
        {block ? (
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-body font-bold">{label}</span>
            {sublabel ? (
              <span className="text-caption text-accent-muted-fg">{sublabel}</span>
            ) : null}
          </span>
        ) : (
          <span className="text-body font-bold">{label}</span>
        )}
        <span className={cn('font-extrabold tabular', block ? 'text-body-md' : 'pr-1.5 text-body')}>
          {amount}
        </span>
      </button>
    </div>
  );
}
