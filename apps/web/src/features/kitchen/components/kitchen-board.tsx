'use client';

import {
  getOrdersListQueryKey,
  type KitchenSettingsDtoOutput,
  type OrderPageDtoOutput,
  type OrdersListParams,
  useOrdersAccept,
  useOrdersComplete,
  useOrdersList,
  useSettingsGetKitchen,
} from '@servo/api-client';
import { RealtimeEvent } from '@servo/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useNow, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { toast } from '@/components/ui/toast';
import { useErrorMessage } from '@/core/errors';
import { useEventSource } from '@/core/realtime/use-event-source';
import { cn } from '@/lib/utils';
import {
  groupByColumn,
  isLate,
  KITCHEN_COLUMNS,
  type KitchenColumn,
  nextStatus,
  waitedMinutes,
} from '../lib/kitchen';

export type KitchenOrder = OrderPageDtoOutput['items'][number];

export const KITCHEN_QUERY: OrdersListParams = { status: [...KITCHEN_COLUMNS], limit: 100 };
const TICK_MS = 30_000;

interface Snapshot {
  previous?: OrderPageDtoOutput;
}

const DOT: Record<KitchenColumn, string> = {
  PENDING: 'bg-secondary',
  COOKING: 'bg-warning-solid',
  READY: 'bg-success-solid',
};

export interface KitchenBoardProps {
  initialOrders: OrderPageDtoOutput;
  initialSettings: KitchenSettingsDtoOutput;
}

/** Chef queue (design handoff §8): 3 columns ≥900px, segmented single column below. */
export function KitchenBoard({ initialOrders, initialSettings }: KitchenBoardProps) {
  const t = useTranslations('admin.kitchen');
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const now = useNow({ updateInterval: TICK_MS });
  const [mobileColumn, setMobileColumn] = useState<KitchenColumn>('PENDING');
  const queryKey = getOrdersListQueryKey(KITCHEN_QUERY);

  const orders = useOrdersList(KITCHEN_QUERY, { query: { initialData: initialOrders } }).data;
  const threshold = useSettingsGetKitchen({ query: { initialData: initialSettings } }).data
    .lateThresholdMinutes;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey });
  };
  useEventSource(
    '/events/staff',
    { [RealtimeEvent.ORDER_CREATED]: refresh, [RealtimeEvent.ORDER_UPDATED]: refresh },
    { onOpen: refresh },
  );

  /** Moves the ticket immediately; rolls back on error. */
  const optimistic = (action: 'accept' | 'complete') => ({
    onMutate: async ({ id }: { id: string }): Promise<Snapshot> => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<OrderPageDtoOutput>(queryKey);
      const status = nextStatus(action);
      queryClient.setQueryData<OrderPageDtoOutput>(queryKey, (data) =>
        data
          ? { ...data, items: data.items.map((o) => (o.id === id ? { ...o, status } : o)) }
          : data,
      );
      return { previous };
    },
    onError: (error: unknown, _vars: { id: string }, context?: Snapshot) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      toast.error(errorMessage(error));
    },
    onSettled: refresh,
  });
  const accept = useOrdersAccept<unknown, Snapshot>({
    mutation: {
      ...optimistic('accept'),
      onSuccess: (order) => toast.success(t('accepted', { code: order.code })),
    },
  });
  const complete = useOrdersComplete<unknown, Snapshot>({
    mutation: {
      ...optimistic('complete'),
      onSuccess: (order) => toast.success(t('completed', { code: order.code })),
    },
  });

  const groups = groupByColumn(orders.items);

  return (
    <div className="flex flex-col gap-4 animate-sw-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-body-sm text-secondary">
          {t('summary', {
            pending: groups.PENDING.length,
            cooking: groups.COOKING.length,
            ready: groups.READY.length,
          })}
        </p>
        <p className="m-0 text-caption text-secondary">
          {t('lateThreshold', { minutes: threshold })}
        </p>
      </div>

      <div className="wide:hidden">
        <Segmented<KitchenColumn>
          fill
          label={t('summary', {
            pending: groups.PENDING.length,
            cooking: groups.COOKING.length,
            ready: groups.READY.length,
          })}
          value={mobileColumn}
          onValueChange={setMobileColumn}
          options={KITCHEN_COLUMNS.map((c) => ({
            value: c,
            label: `${t(`columns.${c}`)} · ${groups[c].length}`,
          }))}
        />
      </div>

      <div className="grid gap-3.5 wide:grid-fit-60">
        {KITCHEN_COLUMNS.map((column) => (
          <section
            key={column}
            aria-labelledby={`kitchen-col-${column}`}
            className={cn('flex flex-col gap-3', column !== mobileColumn && 'hidden wide:flex')}
          >
            <h2
              id={`kitchen-col-${column}`}
              className="m-0 flex items-center gap-2 text-ui font-bold"
            >
              <span aria-hidden className={cn('size-2.5 rounded-pill', DOT[column])} />
              {t(`columns.${column}`)}
              <span className="text-secondary tabular">{groups[column].length}</span>
            </h2>
            {groups[column].length === 0 ? (
              <div className="flex min-h-32 items-center justify-center rounded-panel border-2 border-dashed border-surface-2 text-ui text-secondary">
                {t('noOrders')}
              </div>
            ) : (
              groups[column].map((order) => (
                <KitchenTicket
                  key={order.id}
                  order={order}
                  now={now}
                  threshold={threshold}
                  busy={
                    (accept.isPending && accept.variables.id === order.id) ||
                    (complete.isPending && complete.variables.id === order.id)
                  }
                  onAccept={() => {
                    accept.mutate({ id: order.id });
                  }}
                  onComplete={() => {
                    complete.mutate({ id: order.id });
                  }}
                />
              ))
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

interface KitchenTicketProps {
  order: KitchenOrder;
  now: Date;
  threshold: number;
  busy: boolean;
  onAccept: () => void;
  onComplete: () => void;
}

export function KitchenTicket({
  order,
  now,
  threshold,
  busy,
  onAccept,
  onComplete,
}: KitchenTicketProps) {
  const t = useTranslations('admin.kitchen');
  const tEnums = useTranslations('enums');
  const locale = useLocale();
  const minutes = waitedMinutes(order, now);
  const late = isLate(order, now, threshold);
  const who = order.waiterName
    ? t('waiter', { name: order.waiterName })
    : order.source === 'WEB'
      ? t('web', { fulfilment: tEnums(`fulfilment.${order.fulfilment}`) })
      : tEnums(`orderSource.${order.source}`);

  return (
    <article
      data-testid="kitchen-ticket"
      className="flex flex-col gap-3 rounded-panel bg-surface-1 p-3.5 animate-sw-in"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-tile bg-surface-2 text-body-sm font-extrabold">
          {order.tableName ?? 'W'}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-body-sm font-bold">#{order.code}</span>
          <span className={cn('truncate text-caption', late ? 'text-danger' : 'text-secondary')}>
            {t('waited', { minutes })} · {who}
          </span>
        </div>
        {late ? (
          <Badge tone="danger-solid" size="sm">
            {t('late')}
          </Badge>
        ) : null}
      </div>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {order.items.map((item) => (
          <li key={item.id} className="flex flex-col gap-1">
            <span className="flex items-baseline gap-2">
              <span className="text-body font-extrabold tabular">{item.qty}×</span>
              <span className="text-body-sm font-semibold">
                {locale === 'en' ? item.nameEn : item.nameVi}
              </span>
            </span>
            {item.notes.length > 0 ? (
              <span className="flex flex-wrap gap-1.5 pl-7">
                {item.notes.map((note) => (
                  <span
                    key={note}
                    className="rounded-pill bg-note px-2.5 py-1 text-caption font-semibold text-on-note"
                  >
                    {note}
                  </span>
                ))}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      {order.status === 'PENDING' ? (
        <Button size="block" loading={busy} onClick={onAccept}>
          {t('accept')}
        </Button>
      ) : order.status === 'COOKING' ? (
        <Button
          size="block"
          loading={busy}
          onClick={onComplete}
          className="bg-warning-solid text-on-warning hover:bg-warning-solid"
        >
          {t('complete')}
        </Button>
      ) : (
        <div className="rounded-pill bg-success-soft py-3 text-center text-ui font-bold text-success">
          {t('notified')}
        </div>
      )}
    </article>
  );
}
