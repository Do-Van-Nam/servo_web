'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { ErrorState, Skeleton } from '@/components/ui/feedback';

export interface AdminSkeletonProps {
  /** `stats` = KPI tiles + panels (dashboard / reports), `table` = toolbar + rows, `grid` = cards, `columns` = kitchen. */
  layout: 'stats' | 'table' | 'grid' | 'columns';
}

/** Section placeholder rendered by admin `loading.tsx` files (inside AdminShell). */
export function AdminSkeleton({ layout }: AdminSkeletonProps) {
  const t = useTranslations('common');
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">{t('loading')}</span>
      {layout === 'stats' ? (
        <>
          <div className="grid gap-3 grid-fit-50">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-27 rounded-panel" />
            ))}
          </div>
          <div className="grid gap-3 grid-fit-90">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64 rounded-card" />
            ))}
          </div>
        </>
      ) : null}
      {layout === 'table' ? (
        <>
          <div className="flex justify-between gap-3">
            <Skeleton className="h-11 w-72 rounded-pill" />
            <Skeleton className="h-12 w-40 rounded-pill" />
          </div>
          <Skeleton className="h-96 rounded-card" />
        </>
      ) : null}
      {layout === 'grid' ? (
        <div className="grid gap-3 grid-fill-60">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-36 rounded-panel" />
          ))}
        </div>
      ) : null}
      {layout === 'columns' ? (
        <div className="grid gap-3.5 grid-fit-60">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-96 rounded-panel" />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export interface AdminSectionErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  /** Reports the error (Sentry) — passed in so this component stays free of `core`. */
  report?: (error: Error, extra: { digest?: string }) => void;
}

/** Inline error for admin `error.tsx`: keeps the shell / navigation usable. */
export function AdminSectionError({ error, reset, report }: AdminSectionErrorProps) {
  const t = useTranslations('pages.error');
  useEffect(() => {
    report?.(error, { digest: error.digest });
  }, [error, report]);
  return (
    <div role="alert">
      <ErrorState
        title={t('title')}
        description={t('text')}
        retryLabel={t('retry')}
        onRetry={reset}
      />
    </div>
  );
}
