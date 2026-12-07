import {
  type Fulfilment,
  type OrderSource,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from '@servo/contracts';

export interface OrderItemRecord {
  id: string;
  dishId: string;
  nameVi: string;
  nameEn: string;
  unitPrice: number;
  qty: number;
  notes: string[];
}

/** Order aggregate as read from storage (framework-free). */
export interface OrderRecord {
  id: string;
  number: number;
  source: OrderSource;
  fulfilment: Fulfilment;
  status: OrderStatus;
  tableId: string | null;
  tableName: string | null;
  waiterId: string | null;
  waiterName: string | null;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  customerEmail: string | null;
  deliveryAddress: string | null;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  paymentId: string | null;
  subtotal: number;
  deliveryFee: number;
  vat: number;
  total: number;
  createdAt: Date;
  acceptedAt: Date | null;
  readyAt: Date | null;
  servedAt: Date | null;
  cancelledAt: Date | null;
  items: OrderItemRecord[];
}
