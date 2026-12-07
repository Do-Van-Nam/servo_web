import { Inject, Injectable, type MessageEvent } from '@nestjs/common';
import { ErrorCode, type Order, type QrPlaceOrderRequest, type QrSession } from '@servo/contracts';
import { type Observable } from 'rxjs';
import { AppError } from '@/core/errors/app-error';
import { CallStaffUseCase } from '@/modules/orders/application/call-staff.use-case';
import { OrderStreamQuery } from '@/modules/orders/application/order-stream.query';
import { PlaceOrderUseCase } from '@/modules/orders/application/place-order.use-case';
import { RequestBillUseCase } from '@/modules/orders/application/request-bill.use-case';
import { TableBillService } from '@/modules/orders/application/table-bill.service';
import { QR_TABLE_LOOKUP, type QrTableLookup } from './qr.port';

/** Guest ordering at the table, authorised only by the QR token. */
@Injectable()
export class QrService {
  constructor(
    @Inject(QR_TABLE_LOOKUP) private readonly lookup: QrTableLookup,
    private readonly bills: TableBillService,
    private readonly place: PlaceOrderUseCase,
    private readonly requestBill: RequestBillUseCase,
    private readonly callStaff: CallStaffUseCase,
    private readonly streams: OrderStreamQuery,
  ) {}

  async session(token: string): Promise<QrSession> {
    return this.bills.session(await this.tableId(token));
  }

  async rounds(token: string): Promise<Order[]> {
    return (await this.session(token)).rounds;
  }

  async placeOrder(token: string, input: QrPlaceOrderRequest): Promise<QrSession> {
    const tableId = await this.tableId(token);
    await this.place.execute({ source: 'QR', tableId, lines: input.lines });
    return this.bills.session(tableId);
  }

  async callWaiter(token: string): Promise<void> {
    await this.callStaff.execute(await this.tableId(token));
  }

  async askForBill(token: string): Promise<QrSession> {
    const tableId = await this.tableId(token);
    await this.requestBill.execute(tableId);
    return this.bills.session(tableId);
  }

  async events(token: string): Promise<Observable<MessageEvent>> {
    return this.streams.table(await this.tableId(token));
  }

  private async tableId(token: string): Promise<string> {
    const id = await this.lookup.findTableId(token);
    if (!id) throw new AppError(ErrorCode.NOT_FOUND, 'Unknown table QR code');
    return id;
  }
}
