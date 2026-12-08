import { type Fulfilment, type OrderStatus } from '@servo/contracts';

export type TrackStepKey =
  'received' | 'cooking' | 'outForDelivery' | 'readyForPickup' | 'delivered' | 'pickedUp';

export interface TrackStep {
  key: TrackStepKey;
  state: 'done' | 'current' | 'todo';
  /** ISO time the step was reached, if it was. */
  at: string | null;
}

export interface TrackableOrder {
  status: OrderStatus;
  fulfilment: Fulfilment;
  createdAt: string;
  acceptedAt: string | null;
  readyAt: string | null;
  servedAt: string | null;
}

const STEP_OF: Record<Exclude<OrderStatus, 'CANCELLED'>, number> = {
  PENDING: 0,
  COOKING: 1,
  READY: 2,
  SERVED: 3,
};

/**
 * The 4 tracking steps of a web order (design `trackSteps`): received · cooking ·
 * out for delivery / ready for pickup · delivered / picked up. A served order has every step done.
 */
export function trackSteps(order: TrackableOrder): TrackStep[] {
  const delivery = order.fulfilment === 'DELIVERY';
  const keys: TrackStepKey[] = [
    'received',
    'cooking',
    delivery ? 'outForDelivery' : 'readyForPickup',
    delivery ? 'delivered' : 'pickedUp',
  ];
  const times = [order.createdAt, order.acceptedAt, order.readyAt, order.servedAt];
  const step = order.status === 'CANCELLED' ? -1 : STEP_OF[order.status];
  return keys.map((key, i) => ({
    key,
    state: step === 3 || i < step ? 'done' : i === step ? 'current' : 'todo',
    at: step >= i ? (times[i] ?? null) : null,
  }));
}

/** Typical lead time per fulfilment (design: 35' delivery, 20' pickup). */
export const LEAD_MINUTES: Record<Fulfilment, number> = { DELIVERY: 35, PICKUP: 20, DINE_IN: 20 };

export type TrackEta =
  { kind: 'completed' } | { kind: 'cancelled' } | { kind: 'minutes'; minutes: number };

/** Remaining minutes (never below 5 while the order is still open). */
export function trackEta(order: TrackableOrder, now: Date): TrackEta {
  if (order.status === 'SERVED') return { kind: 'completed' };
  if (order.status === 'CANCELLED') return { kind: 'cancelled' };
  const elapsed = Math.floor((now.getTime() - new Date(order.createdAt).getTime()) / 60_000);
  return {
    kind: 'minutes',
    minutes: Math.max(5, LEAD_MINUTES[order.fulfilment] - Math.max(0, elapsed)),
  };
}
