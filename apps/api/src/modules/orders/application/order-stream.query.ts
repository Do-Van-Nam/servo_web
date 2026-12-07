import { type MessageEvent, Injectable } from '@nestjs/common';
import { type Observable } from 'rxjs';
import { RealtimeService, Topics } from '@/core/realtime/realtime.service';

/** SSE streams for a single order or table (guest tracking, QR page). */
@Injectable()
export class OrderStreamQuery {
  constructor(private readonly realtime: RealtimeService) {}

  order(orderId: string): Observable<MessageEvent> {
    return this.realtime.stream([Topics.order(orderId)]);
  }

  table(tableId: string): Observable<MessageEvent> {
    return this.realtime.stream([Topics.table(tableId)]);
  }
}
