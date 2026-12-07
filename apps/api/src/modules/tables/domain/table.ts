import { type TableStatus, type Zone } from '@servo/contracts';

export interface TableRecord {
  id: string;
  name: string;
  seats: number;
  zone: Zone;
  status: TableStatus;
  qrToken: string;
  deletedAt: Date | null;
  /** Unpaid, non-cancelled dine-in orders. */
  openOrders: number;
}

/** Path of the guest ordering page encoded in the table QR. */
export const qrPath = (qrToken: string): string => `/t/${qrToken}`;
