import { type PaymentMethod } from '@servo/contracts';
import { type BillableOrder, type PaymentRecord } from '../domain/payment';

export interface NewPayment {
  id: string;
  method: PaymentMethod;
  tableId: string;
  cashierId: string;
  subtotal: number;
  vat: number;
  total: number;
  orderIds: string[];
}

export interface PaymentsRepository {
  tableExists(tableId: string): Promise<boolean>;
  openOrdersOfTable(tableId: string): Promise<BillableOrder[]>;
  /** Creates the payment, marks the orders PAID and frees the table — inside the caller's UoW. */
  create(payment: NewPayment): Promise<PaymentRecord>;
  findById(id: string): Promise<PaymentRecord | null>;
}
export const PAYMENTS_REPOSITORY = Symbol('PaymentsRepository');

/**
 * Port for online payment providers (bank QR / card / e-wallet). Not wired yet: web orders
 * are stored UNPAID and confirmed by staff (assumption 5). Implement per provider and bind it
 * in `payments.module.ts` when a gateway is chosen.
 */
export interface PaymentGateway {
  createCheckout(input: { reference: string; amount: number; returnUrl: string }): Promise<{
    redirectUrl: string;
    providerRef: string;
  }>;
  verifyWebhook(
    headers: Record<string, string>,
    rawBody: Buffer,
  ): Promise<{
    providerRef: string;
    paid: boolean;
  }>;
}
export const PAYMENT_GATEWAY = Symbol('PaymentGateway');
