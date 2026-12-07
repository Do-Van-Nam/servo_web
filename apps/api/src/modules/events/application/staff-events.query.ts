import { type MessageEvent, Injectable } from '@nestjs/common';
import { type Observable } from 'rxjs';
import { RealtimeService, Topics } from '@/core/realtime/realtime.service';

@Injectable()
export class StaffEventsQuery {
  constructor(private readonly realtime: RealtimeService) {}

  stream(): Observable<MessageEvent> {
    return this.realtime.stream([Topics.staff]);
  }
}
