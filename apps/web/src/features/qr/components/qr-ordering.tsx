'use client';

import { getQrSessionQueryKey } from '@servo/api-client';
import { isApiError } from '@servo/api-client/errors';
import {
  type Category,
  type Dish,
  ErrorCode,
  formatMoney,
  type QrSession,
  RealtimeEvent,
} from '@servo/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { QrShell } from '@/components/layout/qr-shell';
import { CartBar } from '@/components/ui/cart-bar';
import { ChoiceChips } from '@/components/ui/choice-chips';
import { EmptyState } from '@/components/ui/feedback';
import { Segmented } from '@/components/ui/segmented';
import { toast } from '@/components/ui/toast';
import { useCart } from '@/core/cart';
import { useErrorMessage } from '@/core/errors';
import { useEventSource } from '@/core/realtime/use-event-source';
import { cartSubtotal } from '@/lib/cart-math';
import { dishName } from '@/lib/dish-name';
import {
  useCallStaff,
  usePlaceQrOrder,
  useQrMenu,
  useRequestBill,
  useTableSession,
} from '../api/qr-queries';
import { QrCartSheet } from './qr-cart-sheet';
import { QrDishRow } from './qr-dish-row';
import { QrRounds } from './qr-rounds';

type Tab = 'menu' | 'orders';
const ALL = 'all';

export interface QrOrderingProps {
  token: string;
  initialSession: QrSession;
  dishes: readonly Dish[];
  categories: readonly Category[];
}

/** `/t/[qrToken]`: table ordering — menu, cart sheet, rounds, call staff / bill, live via SSE. */
export function QrOrdering({
  token,
  initialSession,
  dishes: initialDishes,
  categories,
}: QrOrderingProps) {
  const locale = useLocale();
  const t = useTranslations('qr');
  const tc = useTranslations('common');
  const te = useTranslations('enums');
  const errorMessage = useErrorMessage();
  const [tab, setTab] = useState<Tab>('menu');
  const [category, setCategory] = useState<string>(ALL);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sendingRef = useRef(false);
  const queryClient = useQueryClient();

  const table = useTableSession(token, initialSession);
  const menu = useQrMenu(initialDishes);
  const cart = useCart(`qr:${token}`);
  const place = usePlaceQrOrder();
  const callStaff = useCallStaff();
  const requestBill = useRequestBill();

  const session = table.session;
  const refetchSession = () => {
    void table.refetch();
  };
  useEventSource(
    `/qr/${encodeURIComponent(token)}/events`,
    {
      [RealtimeEvent.ORDER_CREATED]: refetchSession,
      [RealtimeEvent.ORDER_UPDATED]: refetchSession,
      [RealtimeEvent.TABLE_UPDATED]: refetchSession,
    },
    { onOpen: refetchSession },
  );

  const visible =
    category === ALL ? menu.dishes : menu.dishes.filter((d) => d.categoryId === category);
  const subtotal = cartSubtotal(cart.lines, menu.byId);
  const where = t('where', { table: session.table.name, zone: te(`zone.${session.table.zone}`) });

  async function send() {
    if (sendingRef.current) return;
    const lines = cart.lines
      .filter((l) => menu.byId.get(l.dishId)?.inStock)
      .map((l) => ({ dishId: l.dishId, qty: l.qty, notes: l.notes }));
    if (lines.length === 0) return;
    sendingRef.current = true;
    try {
      // The API answers with the refreshed table session; the new round is the highest one.
      const next = await place.mutateAsync({ token, data: { lines } });
      const latest = next.rounds.reduce<QrSession['rounds'][number] | null>(
        (top, r) => (top === null || r.round > top.round ? r : top),
        null,
      );
      queryClient.setQueryData(getQrSessionQueryKey(token), next);
      cart.clear();
      setSheetOpen(false);
      setTab('orders');
      toast.success(t('sent', { code: latest?.code ?? '' }));
    } catch (error) {
      toast.error(errorMessage(error));
      if (isApiError(error) && error.code === ErrorCode.DISH_UNAVAILABLE) void menu.refetch();
    } finally {
      sendingRef.current = false;
    }
  }

  async function onCallStaff() {
    try {
      await callStaff.mutateAsync({ token });
      toast.success(t('staffComing', { table: session.table.name }));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  async function onRequestBill() {
    try {
      const next = await requestBill.mutateAsync({ token });
      queryClient.setQueryData(getQrSessionQueryKey(token), next);
      toast.success(t('billRequested'));
    } catch (error) {
      if (isApiError(error) && error.code === ErrorCode.TABLE_NOTHING_TO_BILL)
        toast.info(t('nothingOrdered'));
      else toast.error(errorMessage(error));
    }
  }

  return (
    <QrShell
      where={where}
      tabs={
        <Segmented
          label={t('tabMenu')}
          fill
          surface={2}
          size="sm"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: 'menu', label: t('tabMenu') },
            {
              value: 'orders',
              label:
                session.rounds.length > 0
                  ? t('tabOrdersCount', { count: session.rounds.length })
                  : t('tabOrders'),
            },
          ]}
        />
      }
    >
      {tab === 'menu' ? (
        <div className="flex flex-col gap-3.5 px-4.5 pt-4 pb-32">
          <ChoiceChips
            label={tc('all')}
            scroll
            size="sm"
            value={category}
            onValueChange={setCategory}
            options={[
              { value: ALL, label: tc('all') },
              ...categories.map((c) => ({ value: c.id, label: dishName(c, locale) })),
            ]}
          />
          {visible.length === 0 ? (
            <EmptyState title={t('unavailable')} />
          ) : (
            <div className="flex flex-col gap-2.5">
              {visible.map((dish) => (
                <QrDishRow
                  key={dish.id}
                  dish={dish}
                  qty={cart.qtyOf(dish.id)}
                  onAdd={() => {
                    cart.add(dish.id);
                  }}
                />
              ))}
            </div>
          )}
          {cart.count > 0 ? (
            <CartBar
              variant="block"
              count={cart.count}
              label={t('viewCart')}
              sublabel={t('check')}
              amount={formatMoney(subtotal, locale)}
              onClick={() => {
                setSheetOpen(true);
              }}
            />
          ) : null}
        </div>
      ) : (
        <QrRounds
          session={session}
          onCallStaff={() => {
            void onCallStaff();
          }}
          onRequestBill={() => {
            void onRequestBill();
          }}
          callingStaff={callStaff.isPending}
          requestingBill={requestBill.isPending}
        />
      )}
      <QrCartSheet
        open={sheetOpen && cart.count > 0}
        onOpenChange={setSheetOpen}
        lines={cart.lines}
        byId={menu.byId}
        subtotal={subtotal}
        sending={place.isPending}
        onQty={cart.setQty}
        onNotes={cart.setNotes}
        onSend={() => {
          void send();
        }}
      />
    </QrShell>
  );
}
