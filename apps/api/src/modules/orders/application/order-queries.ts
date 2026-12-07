import { Inject, Injectable } from '@nestjs/common';
import {
  ErrorCode,
  type GuestOrderRef,
  type Order,
  type OrderQuery,
  OrderSource,
  type Paginated,
} from '@servo/contracts';
import { AppError } from '@/core/errors/app-error';
import { decodeOptionalCursor, mapPage } from '@/core/pagination/cursor';
import { parseOrderCode } from '../domain/order-code';
import { type OrderRecord } from '../domain/order';
import { toOrder } from './order.mapper';
import { ORDERS_REPOSITORY, type OrdersRepository } from './orders.port';
import { tokenMatches } from './tracking-token';

@Injectable()
export class OrderQueries {
  constructor(@Inject(ORDERS_REPOSITORY) private readonly repo: OrdersRepository) {}

  async list(query: OrderQuery): Promise<Paginated<Order>> {
    const page = await this.repo.list({
      ...(query.status ? { statuses: query.status } : {}),
      ...(query.source ? { source: query.source } : {}),
      ...(query.tableId ? { tableId: query.tableId } : {}),
      ...(query.cursor ? { cursor: decodeOptionalCursor(query.cursor) } : {}),
      limit: query.limit,
    });
    return mapPage(page, toOrder);
  }

  async get(id: string): Promise<Order> {
    const order = await this.repo.findById(id);
    if (!order) throw new AppError(ErrorCode.NOT_FOUND, 'Order not found');
    return toOrder(order);
  }

  async forCustomer(customerId: string, cursor: string | undefined, limit: number) {
    const page = await this.repo.list({
      customerId,
      ...(cursor ? { cursor: decodeOptionalCursor(cursor) } : {}),
      limit,
    });
    return mapPage(page, toOrder);
  }

  /** Guest tracking: the code must match a web order and the token its stored hash. */
  async track(code: string, token: string): Promise<OrderRecord> {
    const parsed = parseOrderCode(code);
    const order = parsed?.web ? await this.repo.findByNumber(parsed.number) : null;
    if (
      !order ||
      order.source !== OrderSource.WEB ||
      !tokenMatches(token, order.trackingTokenHash)
    ) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Order not found');
    }
    return order;
  }

  /** Orders referenced by the guest `sv_orders` cookie, newest first; invalid refs are skipped. */
  async forGuest(refs: readonly GuestOrderRef[]): Promise<Order[]> {
    const numbers = refs.flatMap((r) => {
      const parsed = parseOrderCode(r.code);
      return parsed?.web ? [parsed.number] : [];
    });
    if (numbers.length === 0) return [];
    const orders = await this.repo.findByNumbers(numbers);
    return orders
      .filter((o) => {
        const ref = refs.find((r) => parseOrderCode(r.code)?.number === o.number);
        return (
          o.source === OrderSource.WEB &&
          ref !== undefined &&
          tokenMatches(ref.token, o.trackingTokenHash)
        );
      })
      .sort((a, b) => b.number - a.number)
      .map(toOrder);
  }
}
