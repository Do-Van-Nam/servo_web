import { ErrorCode, type OrderAction, OrderStatus } from '@servo/contracts';
import { DomainError } from '@/core/errors/app-error';

export type OrderTimestampField = 'acceptedAt' | 'readyAt' | 'servedAt' | 'cancelledAt';

interface Transition {
  from: OrderStatus;
  to: OrderStatus;
  stamp: OrderTimestampField;
}

/** PENDING → COOKING → READY → SERVED; CANCELLED only from PENDING. */
const TRANSITIONS: Readonly<Record<OrderAction, Transition>> = {
  accept: { from: OrderStatus.PENDING, to: OrderStatus.COOKING, stamp: 'acceptedAt' },
  complete: { from: OrderStatus.COOKING, to: OrderStatus.READY, stamp: 'readyAt' },
  serve: { from: OrderStatus.READY, to: OrderStatus.SERVED, stamp: 'servedAt' },
  cancel: { from: OrderStatus.PENDING, to: OrderStatus.CANCELLED, stamp: 'cancelledAt' },
};

export interface TransitionResult {
  status: OrderStatus;
  stamp: OrderTimestampField;
}

export function applyOrderAction(current: OrderStatus, action: OrderAction): TransitionResult {
  const t = TRANSITIONS[action];
  if (t.from !== current) {
    throw new DomainError(
      ErrorCode.ORDER_INVALID_TRANSITION,
      `Cannot ${action} an order that is ${current}`,
    );
  }
  return { status: t.to, stamp: t.stamp };
}

/** Orders still occupying the kitchen (used for "late" detection). */
export const isInKitchen = (status: OrderStatus): boolean =>
  status === OrderStatus.PENDING || status === OrderStatus.COOKING;

/** Minutes elapsed since the order was placed, floored. */
export const minutesSince = (from: Date, now: Date): number =>
  Math.max(0, Math.floor((now.getTime() - from.getTime()) / 60_000));

export const isLate = (
  order: { status: OrderStatus; createdAt: Date },
  thresholdMinutes: number,
  now: Date,
): boolean => isInKitchen(order.status) && minutesSince(order.createdAt, now) >= thresholdMinutes;
