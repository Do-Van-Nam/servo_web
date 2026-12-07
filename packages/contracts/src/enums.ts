import { z } from 'zod';

const values = <T extends Record<string, string>>(o: T) =>
  Object.values(o) as [T[keyof T], ...T[keyof T][]];

export const Role = {
  CUSTOMER: 'CUSTOMER',
  WAITER: 'WAITER',
  CHEF: 'CHEF',
  MANAGER: 'MANAGER',
  ADMIN: 'ADMIN',
} as const;
export type Role = (typeof Role)[keyof typeof Role];
export const RoleSchema = z.enum(values(Role));
export const STAFF_ROLES: readonly Role[] = [Role.WAITER, Role.CHEF, Role.MANAGER, Role.ADMIN];
export const MANAGEMENT_ROLES: readonly Role[] = [Role.MANAGER, Role.ADMIN];
export const KITCHEN_ROLES: readonly Role[] = [Role.CHEF, Role.MANAGER, Role.ADMIN];

export const Shift = {
  MORNING: 'MORNING',
  AFTERNOON: 'AFTERNOON',
  EVENING: 'EVENING',
  FULL_TIME: 'FULL_TIME',
} as const;
export type Shift = (typeof Shift)[keyof typeof Shift];
export const ShiftSchema = z.enum(values(Shift));

export const Zone = { INDOOR: 'INDOOR', OUTDOOR: 'OUTDOOR', VIP: 'VIP' } as const;
export type Zone = (typeof Zone)[keyof typeof Zone];
export const ZoneSchema = z.enum(values(Zone));

export const TableStatus = { FREE: 'FREE', SERVING: 'SERVING', BILLING: 'BILLING' } as const;
export type TableStatus = (typeof TableStatus)[keyof typeof TableStatus];
export const TableStatusSchema = z.enum(values(TableStatus));

export const OrderStatus = {
  PENDING: 'PENDING',
  COOKING: 'COOKING',
  READY: 'READY',
  SERVED: 'SERVED',
  CANCELLED: 'CANCELLED',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];
export const OrderStatusSchema = z.enum(values(OrderStatus));
/** Orders the kitchen still has to deal with. */
export const ACTIVE_ORDER_STATUSES: readonly OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.COOKING,
  OrderStatus.READY,
];

export const OrderSource = { POS: 'POS', QR: 'QR', WEB: 'WEB' } as const;
export type OrderSource = (typeof OrderSource)[keyof typeof OrderSource];
export const OrderSourceSchema = z.enum(values(OrderSource));

export const Fulfilment = { DINE_IN: 'DINE_IN', DELIVERY: 'DELIVERY', PICKUP: 'PICKUP' } as const;
export type Fulfilment = (typeof Fulfilment)[keyof typeof Fulfilment];
export const FulfilmentSchema = z.enum(values(Fulfilment));

export const PaymentMethod = {
  CASH: 'CASH',
  BANK_QR: 'BANK_QR',
  CARD: 'CARD',
  EWALLET: 'EWALLET',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];
export const PaymentMethodSchema = z.enum(values(PaymentMethod));

export const PaymentStatus = { UNPAID: 'UNPAID', PAID: 'PAID' } as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];
export const PaymentStatusSchema = z.enum(values(PaymentStatus));

export const ReservationStatus = {
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
  SEATED: 'SEATED',
  NO_SHOW: 'NO_SHOW',
} as const;
export type ReservationStatus = (typeof ReservationStatus)[keyof typeof ReservationStatus];
export const ReservationStatusSchema = z.enum(values(ReservationStatus));

export const NotificationType = {
  ORDER_CREATED: 'ORDER_CREATED',
  ORDER_READY: 'ORDER_READY',
  ORDER_LATE: 'ORDER_LATE',
  TABLE_CALL_STAFF: 'TABLE_CALL_STAFF',
  TABLE_BILL_REQUESTED: 'TABLE_BILL_REQUESTED',
  RESERVATION_CREATED: 'RESERVATION_CREATED',
  ACCOUNT_SECURITY: 'ACCOUNT_SECURITY',
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];
export const NotificationTypeSchema = z.enum(values(NotificationType));

export const NotificationChannel = { IN_APP: 'IN_APP', EMAIL: 'EMAIL', PUSH: 'PUSH' } as const;
export type NotificationChannel = (typeof NotificationChannel)[keyof typeof NotificationChannel];
export const NotificationChannelSchema = z.enum(values(NotificationChannel));

export const Locale = { VI: 'vi', EN: 'en' } as const;
export type Locale = (typeof Locale)[keyof typeof Locale];
export const LocaleSchema = z.enum(values(Locale));
