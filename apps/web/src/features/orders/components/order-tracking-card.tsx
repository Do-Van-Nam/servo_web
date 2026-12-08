'use client';

import { formatMoney, type Order } from '@servo/contracts';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Divider } from '@/components/ui/card';
import { Stepper } from '@/components/ui/stepper';
import { dishName } from '@/lib/dish-name';
import { trackEta, trackSteps } from '../lib/track-steps';

/** Tracking card (design TRACK): head + ETA chip, 4-step progress, lines and total. */
export function OrderTrackingCard({ order, live = false }: { order: Order; live?: boolean }) {
  const locale = useLocale();
  const t = useTranslations('track');
  const tf = useTranslations('enums.fulfilment');
  const format = useFormatter();
  const now = useNow({ updateInterval: 30_000 });
  const time = (iso: string) =>
    format.dateTime(new Date(iso), { hour: '2-digit', minute: '2-digit' });

  const eta = trackEta(order, now);
  const steps = trackSteps(order).map((step) => ({
    label: t(`steps.${step.key}`),
    sub: step.at ? time(step.at) : '—',
    state: step.state,
  }));

  return (
    <article className="flex flex-col gap-6 rounded-sheet bg-surface-1 p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="text-label text-secondary">
            {t('meta', { fulfilment: tf(order.fulfilment), time: time(order.createdAt) })}
          </div>
          <h2 className="m-0 text-h4">{t('head', { code: order.code })}</h2>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {eta.kind === 'cancelled' ? (
            <Badge tone="danger" size="lg">
              {t('cancelled')}
            </Badge>
          ) : (
            <Badge
              tone={eta.kind === 'completed' ? 'success' : 'accent'}
              size="lg"
              aria-live="polite"
            >
              {eta.kind === 'completed' ? t('completed') : t('eta', { minutes: eta.minutes })}
            </Badge>
          )}
          {live && eta.kind === 'minutes' ? (
            <span className="flex items-center gap-1.5 text-caption text-secondary">
              <span aria-hidden className="size-2 rounded-pill bg-success-solid animate-sw-pulse" />
              {t('live')}
            </span>
          ) : null}
        </div>
      </header>
      <Stepper steps={steps} label={t('progress')} />
      <Divider />
      <div className="flex flex-col gap-2.5">
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3 text-body-sm">
              <span>
                <b>{item.qty}×</b> {dishName(item, locale)}
              </span>
              <span className="font-bold tabular">
                {formatMoney(item.unitPrice * item.qty, locale)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between gap-3 pt-1.5 text-body-md font-extrabold">
          <span>{t('total')}</span>
          <span className="tabular">{formatMoney(order.total, locale)}</span>
        </div>
      </div>
    </article>
  );
}
