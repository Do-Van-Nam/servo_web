import { Controller, type MessageEvent, Sse } from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { STAFF_ROLES } from '@servo/contracts';
import { type Observable } from 'rxjs';
import { Roles } from '@/core/auth/decorators';
import { StaffEventsQuery } from '../application/staff-events.query';

@ApiTags('events')
@SkipThrottle()
@Controller('events')
export class EventsController {
  constructor(private readonly events: StaffEventsQuery) {}

  /** SSE: order.created / order.updated / table.updated / payment.created for dashboards & kitchen. */
  @Roles(...STAFF_ROLES)
  @Sse('staff')
  @ApiProduces('text/event-stream')
  @ApiOkResponse({ description: 'Server-Sent Events stream (topic `staff`)' })
  staff(): Observable<MessageEvent> {
    return this.events.stream();
  }
}
