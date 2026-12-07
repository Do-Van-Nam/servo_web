import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './button';

/** Loading placeholder block (`className` sets the size). */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('animate-sw-skeleton rounded-thumb bg-surface-2', className)} />
  );
}

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
  /** `card` = surface-1 sheet (pages), `plain` = inline text (inside cards). */
  variant?: 'card' | 'plain';
}

/** "Giỏ hàng đang trống" style empty state. */
export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
  variant = 'card',
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3.5 text-center',
        variant === 'card' ? 'rounded-sheet bg-surface-1 px-6 py-10' : 'px-4 py-12 text-secondary',
        className,
      )}
    >
      {icon ? <div className="text-tertiary">{icon}</div> : null}
      <div className={cn(variant === 'card' ? 'text-body-lg font-bold' : 'text-body-sm')}>
        {title}
      </div>
      {description ? (
        <p className="m-0 max-w-form text-body-sm text-secondary">{description}</p>
      ) : null}
      {action}
    </div>
  );
}

export interface ErrorStateProps {
  title: ReactNode;
  description?: ReactNode;
  retryLabel?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title,
  description,
  retryLabel,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center gap-3.5 rounded-sheet bg-surface-1 px-6 py-10 text-center',
        className,
      )}
    >
      <span
        aria-hidden
        className="flex size-14 items-center justify-center rounded-pill bg-danger-soft text-h4 font-extrabold text-danger"
      >
        !
      </span>
      <div className="text-body-lg font-bold">{title}</div>
      {description ? (
        <p className="m-0 max-w-form text-body-sm text-secondary">{description}</p>
      ) : null}
      {onRetry && retryLabel ? (
        <Button variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

export interface LoadMoreProps {
  hasMore: boolean;
  loading?: boolean;
  onLoadMore: () => void;
  label: string;
  className?: string;
}

/** Cursor pagination trigger ("Tải thêm"). Renders nothing when there is no next page. */
export function LoadMore({
  hasMore,
  loading = false,
  onLoadMore,
  label,
  className,
}: LoadMoreProps) {
  if (!hasMore) return null;
  return (
    <div className={cn('flex justify-center py-3', className)}>
      <Button variant="secondary" loading={loading} onClick={onLoadMore}>
        {label}
      </Button>
    </div>
  );
}
