'use client';

import {
  getAnalyticsExportCsvUrl,
  type ReportDtoOutput,
  resolveApiUrl,
  toApiError,
  useAnalyticsReport,
} from '@servo/api-client';
import { formatMoney, type ReportRange } from '@servo/contracts';
import { keepPreviousData } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { BarChart, ProgressBar, StatCard } from '@/components/ui/charts';
import { EmptyState } from '@/components/ui/feedback';
import { Segmented } from '@/components/ui/segmented';
import { toast } from '@/components/ui/toast';
import { useErrorMessage } from '@/core/errors';
import { cn } from '@/lib/utils';
import { relativeWidth, seriesBars } from '../lib/report-bars';

const RANGES: readonly ReportRange[] = ['today', '7d', '30d'];

export interface ReportsViewProps {
  initialRange: ReportRange;
  initial: ReportDtoOutput;
}

/** Revenue report (design "Báo cáo"): range switcher, KPIs vs previous period, charts, CSV export. */
export function ReportsView({ initialRange, initial }: ReportsViewProps) {
  const t = useTranslations('admin.reports');
  const tEnums = useTranslations('enums');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const [range, setRange] = useState<ReportRange>(initialRange);
  const [exporting, setExporting] = useState(false);

  const query = useAnalyticsReport(
    { range },
    {
      query: {
        placeholderData: keepPreviousData,
        ...(range === initialRange ? { initialData: initial } : {}),
      },
    },
  );
  const report = query.data ?? initial;
  const money = (v: number) => formatMoney(v, locale === 'en' ? 'en' : 'vi');
  const name = (d: { nameVi: string; nameEn: string }) => (locale === 'en' ? d.nameEn : d.nameVi);

  const changeRange = (next: ReportRange) => {
    setRange(next);
    // Keep the URL shareable without a server round-trip (Next syncs history state).
    window.history.replaceState(null, '', `?range=${next}`);
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await fetch(resolveApiUrl(getAnalyticsExportCsvUrl({ range })), {
        credentials: 'include',
      });
      if (!res.ok) throw await toApiError(res);
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = `servo-report-${range}-${report.to.slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(t('exported'));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  const delta = (pct: number | null) =>
    pct === null
      ? { delta: t('noPrevious'), tone: 'muted' as const }
      : {
          delta: t('vsPrevious', { delta: `${pct >= 0 ? '+' : ''}${pct}%` }),
          tone: pct >= 0 ? ('success' as const) : ('danger' as const),
        };

  const maxCat = Math.max(0, ...report.byCategory.map((c) => c.pct));
  const maxPay = Math.max(0, ...report.byPaymentMethod.map((p) => p.pct));
  const empty = report.revenue === 0 && report.orders === 0;

  return (
    <div
      className={cn(
        'flex flex-col gap-4 animate-sw-in transition-opacity',
        query.isPlaceholderData && 'opacity-60',
      )}
      aria-busy={query.isFetching}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<ReportRange>
          label={t('revenue')}
          value={range}
          onValueChange={changeRange}
          options={RANGES.map((r) => ({ value: r, label: t(`range.${r}`) }))}
        />
        <Button loading={exporting} onClick={() => void exportCsv()}>
          <Download aria-hidden className="size-4" />
          {t('exportCsv')}
        </Button>
      </div>

      <div className="grid gap-3 grid-fit-50">
        <StatCard
          label={t('revenue')}
          value={money(report.revenue)}
          {...delta(report.revenueDeltaPct)}
        />
        <StatCard
          label={t('orders')}
          value={report.orders.toLocaleString(locale)}
          {...delta(report.ordersDeltaPct)}
        />
        <StatCard
          label={t('avgOrderValue')}
          value={money(report.avgOrderValue)}
          {...delta(report.avgOrderValueDeltaPct)}
        />
      </div>

      <Card padding="lg" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between">
          <h2 className="m-0 text-body-md font-bold">{t('revenue')}</h2>
          <span className="text-caption text-secondary">{t('unitM')}</span>
        </div>
        {empty ? (
          <EmptyState variant="plain" title={t('empty')} />
        ) : (
          <BarChart
            label={t('revenue')}
            size="lg"
            dense={report.series.length > 10}
            data={seriesBars(report.series, report.bucket, locale)}
            formatValue={money}
          />
        )}
      </Card>

      <div className="grid gap-3 grid-fit-80">
        <Card padding="lg" className="flex flex-col gap-3.5">
          <h2 className="m-0 text-body-md font-bold">{t('byCategory')}</h2>
          {report.byCategory.length === 0 ? (
            <EmptyState variant="plain" title={t('empty')} />
          ) : (
            report.byCategory.map((c) => (
              <div key={c.categoryId} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-3 text-ui">
                  <span>{name(c)}</span>
                  <span className="text-secondary">
                    {money(c.revenue)} · <b className="text-primary">{c.pct}%</b>
                  </span>
                </div>
                <ProgressBar label={name(c)} value={relativeWidth(c.pct, maxCat)} />
              </div>
            ))
          )}
        </Card>
        <Card padding="lg" className="flex flex-col gap-3.5">
          <h2 className="m-0 text-body-md font-bold">{t('byPayment')}</h2>
          {report.byPaymentMethod.length === 0 ? (
            <EmptyState variant="plain" title={t('empty')} />
          ) : (
            report.byPaymentMethod.map((p) => {
              const label = tEnums(`paymentMethod.${p.method}`);
              return (
                <div key={p.method} className="flex flex-col gap-1.5">
                  <div className="flex justify-between gap-3 text-ui">
                    <span>{label}</span>
                    <b>{p.pct}%</b>
                  </div>
                  <ProgressBar label={label} tone="success" value={relativeWidth(p.pct, maxPay)} />
                </div>
              );
            })
          )}
        </Card>
      </div>

      <Card padding="lg" className="flex flex-col gap-1.5 overflow-x-auto">
        <h2 className="m-0 pb-2 text-body-md font-bold">{t('topDishes')}</h2>
        {report.topDishes.length === 0 ? (
          <EmptyState variant="plain" title={t('empty')} />
        ) : (
          <table className="w-full min-w-130 border-collapse">
            <thead>
              <tr className="border-b border-surface-3 text-left text-caption font-semibold uppercase tracking-label text-secondary">
                <th scope="col" className="w-10 py-2 font-semibold">
                  {t('rank')}
                </th>
                <th scope="col" className="py-2 font-semibold">
                  {t('dish')}
                </th>
                <th scope="col" className="py-2 text-right font-semibold">
                  {t('sold')}
                </th>
                <th scope="col" className="py-2 text-right font-semibold">
                  {t('revenue')}
                </th>
              </tr>
            </thead>
            <tbody>
              {report.topDishes.map((d, i) => (
                <tr key={d.dishId} className="border-b border-surface-2 text-body-sm">
                  <td className="py-3 font-extrabold text-secondary">{i + 1}</td>
                  <td className="py-3 font-semibold">{name(d)}</td>
                  <td className="py-3 text-right tabular">{d.sold.toLocaleString(locale)}</td>
                  <td className="py-3 text-right font-bold tabular">{money(d.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
