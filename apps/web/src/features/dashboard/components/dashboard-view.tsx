'use client';

import {
  useAnalyticsLiveOrders,
  useAnalyticsRevenueByHour,
  useAnalyticsSummary,
  useAnalyticsTables,
  useAnalyticsTopDishes,
} from '@servo/api-client';
import { formatMoney, RealtimeEvent, TableStatus } from '@servo/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { StatusChip } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { BarChart, ProgressBar, StatCard } from '@/components/ui/charts';
import { EmptyState } from '@/components/ui/feedback';
import { useEventSource } from '@/core/realtime/use-event-source';
import { formatPct, hourBars } from '../lib/format';
import type { DashboardData } from '../lib/types';

const DASHBOARD_PREFIX = '/api/v1/dashboard';
const LIVE_REFRESH_MS = 60_000;

const TABLE_TONE = { FREE: 'free', SERVING: 'serving', BILLING: 'billing' } as const;

/** Manager overview (design "Tổng quan"): SSR snapshot, then live via `/events/staff`. */
export function DashboardView({ initial }: { initial: DashboardData }) {
  const t = useTranslations('admin.dashboard');
  const tEnums = useTranslations('enums');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const queryClient = useQueryClient();

  const summary = useAnalyticsSummary({ query: { initialData: initial.summary } }).data;
  const hourly = useAnalyticsRevenueByHour({ query: { initialData: initial.revenueByHour } }).data;
  const live = useAnalyticsLiveOrders({
    query: { initialData: initial.liveOrders, refetchInterval: LIVE_REFRESH_MS },
  }).data;
  const tables = useAnalyticsTables({ query: { initialData: initial.tables } }).data;
  const top = useAnalyticsTopDishes({ query: { initialData: initial.topDishes } }).data;

  const refresh = () => {
    void queryClient.invalidateQueries({
      predicate: (q) =>
        typeof q.queryKey[0] === 'string' && q.queryKey[0].startsWith(DASHBOARD_PREFIX),
    });
  };
  useEventSource(
    '/events/staff',
    {
      [RealtimeEvent.ORDER_CREATED]: refresh,
      [RealtimeEvent.ORDER_UPDATED]: refresh,
      [RealtimeEvent.TABLE_UPDATED]: refresh,
      [RealtimeEvent.PAYMENT_CREATED]: refresh,
    },
    { onOpen: refresh },
  );

  const money = (v: number) => formatMoney(v, locale === 'en' ? 'en' : 'vi');
  const delta = summary.revenueDeltaPct;
  const name = (d: { nameVi: string; nameEn: string }) => (locale === 'en' ? d.nameEn : d.nameVi);

  return (
    <div className="flex flex-col gap-4 animate-sw-in">
      <div className="grid gap-3 grid-fit-50">
        <StatCard
          label={t('revenueToday')}
          value={money(summary.revenueToday)}
          delta={delta === null ? undefined : t('vsYesterday', { delta: formatPct(delta) })}
          tone={delta === null ? 'muted' : delta >= 0 ? 'success' : 'danger'}
        />
        <StatCard
          label={t('orders')}
          value={summary.ordersToday.toLocaleString(locale)}
          delta={t('avgPerOrder', { amount: money(summary.avgOrderValue) })}
          tone="muted"
        />
        <StatCard
          label={t('tablesInUse')}
          value={`${summary.tablesInUse}/${summary.tablesTotal}`}
          delta={t('occupancy', { pct: summary.occupancyPct })}
          tone="accent"
        />
        <StatCard
          label={t('inKitchen')}
          value={String(summary.ordersInKitchen)}
          delta={t('lateOrders', {
            count: summary.lateOrders,
            minutes: summary.lateThresholdMinutes,
          })}
          tone={summary.lateOrders > 0 ? 'danger' : 'muted'}
        />
      </div>

      <div className="grid gap-3 grid-fit-90">
        <Card padding="lg" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h2 className="m-0 text-body-md font-bold">{t('revByHour')}</h2>
            <span className="text-caption text-secondary">{t('unitM')}</span>
          </div>
          <BarChart
            label={t('revByHour')}
            maxFill={0.78}
            data={hourBars(hourly.points, locale)}
            formatValue={money}
          />
        </Card>

        <Card padding="lg" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="m-0 text-body-md font-bold">{t('liveOrders')}</h2>
            <span className="text-caption text-secondary">
              {t('liveCount', { count: live.items.length })}
            </span>
          </div>
          {live.items.length === 0 ? (
            <EmptyState variant="plain" title={t('liveEmpty')} />
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {live.items.map((o) => (
                <li
                  key={o.id}
                  className="flex items-center gap-3 rounded-tile bg-surface-2 px-3 py-2.5"
                >
                  <span className="min-w-14.5 text-body-sm font-extrabold">{o.where}</span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-ui font-semibold">
                      #{o.code} · {tCommon('items', { count: o.itemCount })}
                    </span>
                    <span className="truncate text-caption text-secondary">
                      {tEnums(`orderSource.${o.source}`)} ·{' '}
                      {o.minutesAgo <= 0
                        ? tCommon('justNow')
                        : tCommon('minutes', { count: o.minutesAgo })}
                    </span>
                  </span>
                  <StatusChip kind="order" status={o.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card padding="lg" className="flex flex-col gap-3.5">
          <div className="flex items-baseline justify-between">
            <h2 className="m-0 text-body-md font-bold">{t('tableStatus')}</h2>
            <span className="text-label font-bold text-accent-text">
              {t('inUse', { pct: summary.occupancyPct })}
            </span>
          </div>
          {Object.values(TableStatus).map((status) => {
            const n = tables.counts[status] ?? 0;
            const label = tEnums(`tableStatus.${status}`);
            return (
              <div key={status} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-ui">
                  <span>{label}</span>
                  <span className="font-bold tabular">{n}</span>
                </div>
                <ProgressBar
                  label={label}
                  tone={TABLE_TONE[status]}
                  value={tables.total > 0 ? (n / tables.total) * 100 : 0}
                />
              </div>
            );
          })}
        </Card>

        <Card padding="lg" className="flex flex-col gap-2.5">
          <h2 className="m-0 text-body-md font-bold">{t('topDishes')}</h2>
          {top.items.length === 0 ? (
            <EmptyState variant="plain" title={t('topEmpty')} />
          ) : (
            <ol className="m-0 flex list-none flex-col p-0">
              {top.items.map((d, i) => (
                <li key={d.dishId} className="flex items-center gap-3 py-1.5">
                  <span className="flex size-6.5 items-center justify-center rounded-sm bg-accent-soft text-caption font-extrabold text-accent-text">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-body-sm">{name(d)}</span>
                  <span className="text-label text-secondary">
                    {t('soldCount', { count: d.sold })}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
