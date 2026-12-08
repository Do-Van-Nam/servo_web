'use client';

import { formatMoney, type QrSession } from '@servo/contracts';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { StatusChip } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { cn } from '@/lib/utils';
import { noteLabel, roundTone } from '../lib/note-presets';

export interface QrRoundsProps {
  session: QrSession;
  onCallStaff: () => void;
  onRequestBill: () => void;
  callingStaff: boolean;
  requestingBill: boolean;
}

/** "Món đã gọi" tab: one card per round, running table total, call staff / ask for the bill. */
export function QrRounds({
  session,
  onCallStaff,
  onRequestBill,
  callingStaff,
  requestingBill,
}: QrRoundsProps) {
  const locale = useLocale();
  const t = useTranslations('qr');
  const format = useFormatter();
  const rounds = [...session.rounds].sort((a, b) => b.round - a.round);

  return (
    <div className="flex flex-col gap-3 px-4.5 pt-4 pb-8">
      {rounds.length === 0 ? (
        <EmptyState title={t('none')} />
      ) : (
        rounds.map((order) => {
          const tone = roundTone(order.status);
          return (
            <article
              key={order.id}
              className={cn(
                'flex flex-col gap-2.5 rounded-panel border-[1.5px] bg-surface-1 p-4',
                tone === 'success' && 'border-success-solid',
                tone === 'warning' && 'border-warning-solid',
                tone === 'neutral' && 'border-surface-2',
              )}
            >
              <header className="flex items-center justify-between gap-2">
                <h3 className="m-0 text-body font-extrabold">
                  {t('round', {
                    round: order.round,
                    time: format.dateTime(new Date(order.createdAt), {
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                  })}
                </h3>
                <StatusChip kind="order" status={order.status} />
              </header>
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {order.items.map((item) => (
                  <li key={item.id} className="flex flex-col">
                    <span className="flex justify-between gap-3 text-body-sm">
                      <span>
                        {item.qty}× {locale === 'en' ? item.nameEn : item.nameVi}
                      </span>
                      <span className="tabular text-secondary">
                        {formatMoney(item.unitPrice * item.qty, locale)}
                      </span>
                    </span>
                    {item.notes.length > 0 ? (
                      <span className="text-label text-warning">
                        {t('note', {
                          notes: item.notes.map((n) => noteLabel(n, locale)).join(', '),
                        })}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </article>
          );
        })
      )}
      <section className="mt-2 flex flex-col gap-3 rounded-panel bg-surface-1 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-body text-secondary">{t('runningTotal')}</span>
          <span className="text-title font-extrabold tabular">
            {formatMoney(session.total, locale)}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" size="lg" onClick={onCallStaff} loading={callingStaff}>
            {t('callStaff')}
          </Button>
          <Button
            variant="primary"
            size="lg"
            onClick={onRequestBill}
            loading={requestingBill}
            disabled={rounds.length === 0}
          >
            {t('askBill')}
          </Button>
        </div>
      </section>
    </div>
  );
}
