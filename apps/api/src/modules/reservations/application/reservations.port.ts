import { type Paginated, type ReservationStatus, type Zone } from '@servo/contracts';
import { type CursorPayload } from '@/core/pagination/cursor';
import { type ExistingBooking, type TableCapacity } from '../domain/availability';
import { type ReservationRecord } from '../domain/reservation';

export interface NewReservation {
  id: string;
  code: string;
  date: string;
  time: string;
  partySize: number;
  zone: Zone;
  name: string;
  phone: string;
  email: string | null;
  note: string | null;
  tableId: string;
  customerId: string | null;
}

export interface ReservationsRepository {
  tablesInZone(zone: Zone): Promise<TableCapacity[]>;
  /** Bookings of the date + zone that still hold a table. */
  holdingBookings(date: string, zone: Zone): Promise<ExistingBooking[]>;
  codeExists(code: string): Promise<boolean>;
  create(reservation: NewReservation): Promise<ReservationRecord>;
  list(filter: {
    date?: string;
    status?: ReservationStatus;
    cursor?: CursorPayload;
    limit: number;
  }): Promise<Paginated<ReservationRecord>>;
  findById(id: string): Promise<ReservationRecord | null>;
  updateStatus(id: string, status: ReservationStatus): Promise<ReservationRecord>;
}
export const RESERVATIONS_REPOSITORY = Symbol('ReservationsRepository');

/** Outbound SMS (booking confirmation). Dev adapter only logs (assumption 6). */
export interface SmsSender {
  send(phone: string, message: string): Promise<void>;
}
export const SMS_SENDER = Symbol('SmsSender');
