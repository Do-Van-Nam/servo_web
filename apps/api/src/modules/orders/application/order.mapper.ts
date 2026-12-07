import { type Order, orderCode } from '@servo/contracts';
import { type OrderRecord } from '../domain/order';

const iso = (d: Date | null): string | null => (d ? d.toISOString() : null);

export const toOrder = (o: OrderRecord): Order => ({
  id: o.id,
  number: o.number,
  code: orderCode(o.number, o.source),
  source: o.source,
  fulfilment: o.fulfilment,
  status: o.status,
  tableId: o.tableId,
  tableName: o.tableName,
  waiterId: o.waiterId,
  waiterName: o.waiterName,
  customerName: o.customerName,
  customerPhone: o.customerPhone,
  deliveryAddress: o.deliveryAddress,
  paymentMethod: o.paymentMethod,
  paymentStatus: o.paymentStatus,
  items: o.items.map((i) => ({
    id: i.id,
    dishId: i.dishId,
    nameVi: i.nameVi,
    nameEn: i.nameEn,
    unitPrice: i.unitPrice,
    qty: i.qty,
    notes: i.notes,
  })),
  subtotal: o.subtotal,
  deliveryFee: o.deliveryFee,
  vat: o.vat,
  total: o.total,
  createdAt: o.createdAt.toISOString(),
  acceptedAt: iso(o.acceptedAt),
  readyAt: iso(o.readyAt),
  servedAt: iso(o.servedAt),
});
