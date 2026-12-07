import { ReservationStatus } from '@servo/contracts';

/** Vietnam has no DST: Asia/Ho_Chi_Minh is always UTC+07:00. */
export const RESTAURANT_UTC_OFFSET = '+07:00';

export interface TableCapacity {
  id: string;
  seats: number;
}

export interface ExistingBooking {
  tableId: string | null;
  time: string;
}

/** Statuses that still hold a table. */
export const HOLDING_STATUSES: readonly ReservationStatus[] = [
  ReservationStatus.CONFIRMED,
  ReservationStatus.SEATED,
];

export const toMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/** Instant of a local restaurant date + `HH:mm` slot. */
export const slotInstant = (date: string, time: string): Date =>
  new Date(`${date}T${time}:00${RESTAURANT_UTC_OFFSET}`);

/**
 * Tables of the zone that seat the party and are not held by another booking whose
 * hold window overlaps the slot (|Δt| < hold). Smallest fitting table first.
 */
export function freeTables(
  tables: readonly TableCapacity[],
  bookings: readonly ExistingBooking[],
  time: string,
  partySize: number,
  holdMinutes: number,
): TableCapacity[] {
  const at = toMinutes(time);
  const held = new Set(
    bookings
      .filter((b) => b.tableId !== null && Math.abs(toMinutes(b.time) - at) < holdMinutes)
      .map((b) => b.tableId),
  );
  return tables
    .filter((t) => t.seats >= partySize && !held.has(t.id))
    .sort((a, b) => a.seats - b.seats || a.id.localeCompare(b.id));
}

export interface SlotAvailability {
  time: string;
  available: boolean;
}

/** A slot is available when it is in the future and at least one fitting table is free. */
export function computeAvailability(input: {
  date: string;
  slots: readonly string[];
  tables: readonly TableCapacity[];
  bookings: readonly ExistingBooking[];
  partySize: number;
  holdMinutes: number;
  now: Date;
}): SlotAvailability[] {
  return input.slots.map((time) => ({
    time,
    available:
      slotInstant(input.date, time).getTime() > input.now.getTime() &&
      freeTables(input.tables, input.bookings, time, input.partySize, input.holdMinutes).length > 0,
  }));
}

/** `DB` + 4 digits, e.g. `DB4812`. */
export const reservationCode = (random: () => number): string =>
  `DB${String(Math.floor(random() * 9_000) + 1_000)}`;
