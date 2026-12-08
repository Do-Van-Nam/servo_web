'use client';

import { formatMoney, type Order } from '@servo/contracts';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { StatusChip } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { useErrorMessage } from '@/core/errors';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { useGuestOrders, useMemberOrders } from '../api/order-queries';
import { mergeOrders } from '../lib/merge-orders';
import { OrderTrackingCard } from './order-tracking-card';

/**
 * `/orders`: latest order tracked in place (polled while open) + earlier orders.
 * Guests see orders remembered in this browser; signed-in customers also their account history.
 */
export function MyOrders({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations('orders');
  const tc = useTranslations('common');
  const tn = useTranslations('nav');
  const locale = useLocale();
  const format = useFormatter();
  const errorMessage = useErrorMessage();
  const guest = useGuestOrders();
  const member = useMemberOrders(signedIn);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const orders: Order[] = mergeOrders<Order>(guest.data, member.data?.items);
  const loading = guest.isPending || (signedIn && member.isPending);
  const failed = guest.isError && (!signedIn || member.isError);

  if (loading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label={tc('loading')}>
        <Skeleton className="h-80 rounded-sheet" />
        <Skeleton className="h-20 rounded-card" />
      </div>
    );
  }
  if (failed && orders.length === 0) {
    return (
      <ErrorState
        title={errorMessage(guest.error)}
        retryLabel={tc('retry')}
        onRetry={() => {
          void guest.refetch();
          if (signedIn) void member.refetch();
        }}
      />
    );
  }
  if (orders.length === 0) {
    return (
      <EmptyState
        title={t('empty')}
        action={
          <Link href="/menu" className={buttonVariants({ variant: 'primary', size: 'md' })}>
            {t('orderOnline')}
          </Link>
        }
      />
    );
  }

  const selected = orders.find((o) => o.id === selectedId) ?? orders[0];
  const others = orders.filter((o) => o.id !== selected?.id);

  return (
    <div className="flex flex-col gap-6">
      {selected ? <OrderTrackingCard order={selected} /> : null}
      {others.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="m-0 text-section font-extrabold">{t('history')}</h2>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {others.map((order) => (
              <li key={order.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(order.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={cn(
                    'focus-ring flex w-full flex-wrap items-center justify-between gap-3 rounded-row bg-surface-1 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-surface-2',
                  )}
                >
                  <span className="flex flex-col gap-0.5">
                    <span className="text-body font-bold">
                      {t('orderCode', { code: order.code })}
                    </span>
                    <span className="text-label text-secondary">
                      {t('placedAt', {
                        time: format.dateTime(new Date(order.createdAt), {
                          day: 'numeric',
                          month: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        }),
                      })}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <StatusChip kind="order" status={order.status} />
                    <span className="min-w-24 text-right text-body font-extrabold tabular">
                      {formatMoney(order.total, locale)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {signedIn ? null : (
        <p className="m-0 text-label text-secondary">
          {t('signInHint')}{' '}
          <Link href="/login?next=/orders" className="font-bold text-accent-text hover:underline">
            {tn('login')}
          </Link>
        </p>
      )}
    </div>
  );
}
