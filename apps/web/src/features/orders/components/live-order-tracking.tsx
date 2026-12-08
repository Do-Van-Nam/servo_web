'use client';

import { type Order, RealtimeEvent } from '@servo/contracts';
import { useEventSource } from '@/core/realtime/use-event-source';
import { useTrackedOrder } from '../api/order-queries';
import { OrderTrackingCard } from './order-tracking-card';

/** `/orders/[code]?token=`: tracking card kept live through the order SSE stream. */
export function LiveOrderTracking({ initial, token }: { initial: Order; token: string }) {
  const query = useTrackedOrder(initial.code, token, initial);
  const order = query.data;
  const finished = order.status === 'SERVED' || order.status === 'CANCELLED';
  const refetch = () => {
    void query.refetch();
  };
  const status = useEventSource(
    `/public/orders/${encodeURIComponent(initial.code)}/events?token=${encodeURIComponent(token)}`,
    { [RealtimeEvent.ORDER_UPDATED]: refetch },
    { enabled: !finished, onOpen: refetch },
  );
  return <OrderTrackingCard order={order} live={status === 'open'} />;
}
