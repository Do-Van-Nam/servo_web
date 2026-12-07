import { Body, Controller, Get, type MessageEvent, Param, Post, Sse } from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import {
  OkSchema,
  OrderSchema,
  QrPlaceOrderRequestSchema,
  QrSessionSchema,
} from '@servo/contracts';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { type Observable } from 'rxjs';
import { z } from 'zod';
import { Public } from '@/core/auth/decorators';
import { QrService } from '../application/qr.service';

class QrSessionDto extends createZodDto(QrSessionSchema) {}
class QrRoundsDto extends createZodDto(z.array(OrderSchema)) {}
class QrPlaceOrderDto extends createZodDto(QrPlaceOrderRequestSchema) {}
class OkDto extends createZodDto(OkSchema) {}

const TokenParam = () => Param('token');

/** Public, token-authorised endpoints used by the table QR page (`/t/<token>`). */
@ApiTags('qr')
@Public()
@Throttle({ default: { limit: 60, ttl: 60_000 } })
@Controller('qr/:token')
export class QrController {
  constructor(private readonly qr: QrService) {}

  @Get()
  @ZodResponse({ status: 200, type: QrSessionDto })
  session(@TokenParam() token: string) {
    return this.qr.session(token);
  }

  @Get('orders')
  @ZodResponse({ status: 200, type: QrRoundsDto })
  rounds(@TokenParam() token: string) {
    return this.qr.rounds(token);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('orders')
  @ZodResponse({ status: 201, type: QrSessionDto })
  placeOrder(@TokenParam() token: string, @Body() body: QrPlaceOrderDto) {
    return this.qr.placeOrder(token, body);
  }

  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('call-staff')
  @ZodResponse({ status: 201, type: OkDto })
  async callStaff(@TokenParam() token: string) {
    await this.qr.callWaiter(token);
    return { ok: true as const };
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('request-bill')
  @ZodResponse({ status: 201, type: QrSessionDto })
  requestBill(@TokenParam() token: string) {
    return this.qr.askForBill(token);
  }

  /** SSE: order / table changes of this table. */
  @SkipThrottle()
  @Sse('events')
  @ApiProduces('text/event-stream')
  @ApiOkResponse({ description: 'Server-Sent Events stream of the table' })
  events(@TokenParam() token: string): Promise<Observable<MessageEvent>> {
    return this.qr.events(token);
  }
}
