import { Injectable } from '@nestjs/common';
import { type Paginated, type ReservationStatus, type Zone } from '@servo/contracts';
import { TransactionHost } from '@/core/database/prisma.service';
import { paginate } from '@/core/pagination/cursor';
import { type Prisma } from '@/generated/prisma/client';
import { type NewReservation, type ReservationsRepository } from '../application/reservations.port';
import { type ExistingBooking, HOLDING_STATUSES, type TableCapacity } from '../domain/availability';
import { type ReservationRecord } from '../domain/reservation';

const INCLUDE = { table: { select: { name: true } } } satisfies Prisma.ReservationInclude;
type Row = Prisma.ReservationGetPayload<{ include: typeof INCLUDE }>;

/** `@db.Date` columns round-trip as UTC midnight. */
const toDbDate = (date: string): Date => new Date(`${date}T00:00:00.000Z`);
const fromDbDate = (date: Date): string => date.toISOString().slice(0, 10);

const toRecord = (r: Row): ReservationRecord => ({
  id: r.id,
  code: r.code,
  date: fromDbDate(r.date),
  time: r.time,
  partySize: r.partySize,
  zone: r.zone,
  name: r.name,
  phone: r.phone,
  email: r.email,
  note: r.note,
  status: r.status,
  tableId: r.tableId,
  tableName: r.table?.name ?? null,
  createdAt: r.createdAt,
});

@Injectable()
export class PrismaReservationsRepository implements ReservationsRepository {
  constructor(private readonly db: TransactionHost) {}

  tablesInZone(zone: Zone): Promise<TableCapacity[]> {
    return this.db.client.diningTable.findMany({
      where: { zone, deletedAt: null },
      select: { id: true, seats: true },
    });
  }

  holdingBookings(date: string, zone: Zone): Promise<ExistingBooking[]> {
    return this.db.client.reservation.findMany({
      where: { date: toDbDate(date), zone, status: { in: [...HOLDING_STATUSES] } },
      select: { tableId: true, time: true },
    });
  }

  async codeExists(code: string): Promise<boolean> {
    return (await this.db.client.reservation.count({ where: { code } })) > 0;
  }

  async create(r: NewReservation): Promise<ReservationRecord> {
    const row = await this.db.client.reservation.create({
      data: { ...r, date: toDbDate(r.date) },
      include: INCLUDE,
    });
    return toRecord(row);
  }

  async list(filter: {
    date?: string;
    status?: ReservationStatus;
    cursor?: { id: string };
    limit: number;
  }): Promise<Paginated<ReservationRecord>> {
    const rows = await this.db.client.reservation.findMany({
      where: {
        ...(filter.date ? { date: toDbDate(filter.date) } : {}),
        ...(filter.status ? { status: filter.status } : {}),
        ...(filter.cursor ? { id: { lt: filter.cursor.id } } : {}),
      },
      orderBy: { id: 'desc' },
      take: filter.limit + 1,
      include: INCLUDE,
    });
    return paginate(rows.map(toRecord), filter.limit, (r) => ({ id: r.id }));
  }

  async findById(id: string): Promise<ReservationRecord | null> {
    const row = await this.db.client.reservation.findUnique({ where: { id }, include: INCLUDE });
    return row ? toRecord(row) : null;
  }

  async updateStatus(id: string, status: ReservationStatus): Promise<ReservationRecord> {
    return toRecord(
      await this.db.client.reservation.update({
        where: { id },
        data: { status },
        include: INCLUDE,
      }),
    );
  }
}
