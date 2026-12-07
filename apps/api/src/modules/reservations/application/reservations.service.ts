import { randomInt } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  type Availability,
  type AvailabilityQuery,
  type CreateReservationRequest,
  ErrorCode,
  NotificationType,
  type Paginated,
  type Reservation,
  type ReservationQuery,
  type ReservationStatus,
  Role,
} from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { UNIT_OF_WORK, type UnitOfWork } from '@/core/database/unit-of-work';
import { AppError } from '@/core/errors/app-error';
import { MailService } from '@/core/mail/mail.service';
import { type Notifier, NOTIFIER } from '@/core/notify/notifier.port';
import { decodeOptionalCursor, mapPage } from '@/core/pagination/cursor';
import {
  RESTAURANT_SETTINGS,
  type RestaurantSettingsReader,
} from '@/modules/settings/application/settings.port';
import {
  computeAvailability,
  freeTables,
  reservationCode,
  slotInstant,
} from '../domain/availability';
import { type ReservationRecord } from '../domain/reservation';
import {
  RESERVATIONS_REPOSITORY,
  type ReservationsRepository,
  SMS_SENDER,
  type SmsSender,
} from './reservations.port';

const CODE_ATTEMPTS = 8;
const randomUnit = (): number => randomInt(0, 1_000_000) / 1_000_000;

export const toReservation = (r: ReservationRecord): Reservation => ({
  id: r.id,
  code: r.code,
  date: r.date,
  time: r.time,
  partySize: r.partySize,
  zone: r.zone,
  name: r.name,
  phone: r.phone,
  note: r.note,
  status: r.status,
  tableName: r.tableName,
  createdAt: r.createdAt.toISOString(),
});

@Injectable()
export class ReservationsService {
  constructor(
    @Inject(RESERVATIONS_REPOSITORY) private readonly repo: ReservationsRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(RESTAURANT_SETTINGS) private readonly settings: RestaurantSettingsReader,
    @Inject(SMS_SENDER) private readonly sms: SmsSender,
    @Inject(NOTIFIER) private readonly notifier: Notifier,
    private readonly mail: MailService,
  ) {}

  async availability(query: AvailabilityQuery, now: Date = new Date()): Promise<Availability> {
    const restaurant = await this.settings.getRestaurant();
    const [tables, bookings] = await Promise.all([
      this.repo.tablesInZone(query.zone),
      this.repo.holdingBookings(query.date, query.zone),
    ]);
    return {
      date: query.date,
      slots: computeAvailability({
        date: query.date,
        slots: restaurant.reservationSlots,
        tables,
        bookings,
        partySize: query.partySize,
        holdMinutes: restaurant.reservationHoldMinutes,
        now,
      }),
    };
  }

  async create(
    input: CreateReservationRequest,
    customerId: string | null,
    now: Date = new Date(),
  ): Promise<Reservation> {
    const restaurant = await this.settings.getRestaurant();
    if (!restaurant.reservationSlots.includes(input.time)) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, 'Unknown time slot');
    }
    if (slotInstant(input.date, input.time).getTime() <= now.getTime()) {
      throw new AppError(ErrorCode.SLOT_IN_PAST, 'This time slot has passed');
    }

    const created = await this.uow.run(async () => {
      const [tables, bookings] = await Promise.all([
        this.repo.tablesInZone(input.zone),
        this.repo.holdingBookings(input.date, input.zone),
      ]);
      const table = freeTables(
        tables,
        bookings,
        input.time,
        input.partySize,
        restaurant.reservationHoldMinutes,
      )[0];
      if (!table) throw new AppError(ErrorCode.SLOT_FULLY_BOOKED, 'This time slot is fully booked');
      return this.repo.create({
        id: uuidv7(),
        code: await this.uniqueCode(),
        date: input.date,
        time: input.time,
        partySize: input.partySize,
        zone: input.zone,
        name: input.name,
        phone: input.phone,
        email: input.email ?? null,
        note: input.note ?? null,
        tableId: table.id,
        customerId,
      });
    });

    await this.confirm(created, restaurant.name);
    return toReservation(created);
  }

  async list(query: ReservationQuery): Promise<Paginated<Reservation>> {
    const page = await this.repo.list({
      ...(query.date ? { date: query.date } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.cursor ? { cursor: decodeOptionalCursor(query.cursor) } : {}),
      limit: query.limit,
    });
    return mapPage(page, toReservation);
  }

  async updateStatus(id: string, status: ReservationStatus): Promise<Reservation> {
    if (!(await this.repo.findById(id))) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Reservation not found');
    }
    return toReservation(await this.repo.updateStatus(id, status));
  }

  private async uniqueCode(): Promise<string> {
    for (let i = 0; i < CODE_ATTEMPTS; i += 1) {
      const code = reservationCode(randomUnit);
      if (!(await this.repo.codeExists(code))) return code;
    }
    throw new AppError(ErrorCode.CONFLICT, 'Could not allocate a reservation code');
  }

  /** SMS + optional e-mail + manager notification; failures never undo the booking. */
  private async confirm(r: ReservationRecord, restaurantName: string): Promise<void> {
    const [y, m, d] = r.date.split('-');
    const message = `${restaurantName}: dat ban ${r.code} - ${r.time} ${d ?? ''}/${m ?? ''}/${y ?? ''}, ${String(r.partySize)} khach.`;
    await Promise.allSettled([
      this.sms.send(r.phone, message),
      r.email
        ? this.mail.send({
            template: 'reservation-confirmation',
            to: r.email,
            locale: 'vi',
            props: {
              name: r.name,
              code: r.code,
              date: r.date,
              time: r.time,
              partySize: r.partySize,
              zone: r.zone,
            },
          })
        : Promise.resolve(),
      this.notifier.notify({
        type: NotificationType.RESERVATION_CREATED,
        recipients: { roles: [Role.MANAGER] },
        params: { code: r.code, name: r.name, date: r.date, time: r.time, partySize: r.partySize },
        link: null,
      }),
    ]);
  }
}
