import { type ReservationStatus, type Zone } from '@servo/contracts';

export interface ReservationRecord {
  id: string;
  code: string;
  /** `YYYY-MM-DD` (restaurant local date). */
  date: string;
  time: string;
  partySize: number;
  zone: Zone;
  name: string;
  phone: string;
  email: string | null;
  note: string | null;
  status: ReservationStatus;
  tableId: string | null;
  tableName: string | null;
  createdAt: Date;
}
