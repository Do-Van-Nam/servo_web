import {
  Body,
  Controller,
  Get,
  type MessageEvent,
  Param,
  Post,
  Query,
  Req,
  Res,
  Sse,
} from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { type Response } from 'express';
import { ZodResponse } from 'nestjs-zod';
import { type Observable } from 'rxjs';
import { type AuthenticatedRequest, type AuthUser } from '@/core/auth/auth.types';
import { CurrentUser, Public } from '@/core/auth/decorators';
import { AppConfig } from '@/core/config/app-config';
import { toOrder } from '../application/order.mapper';
import { OrderQueries } from '../application/order-queries';
import { OrderStreamQuery } from '../application/order-stream.query';
import { PlaceOrderUseCase } from '../application/place-order.use-case';
import { preferredLocale, readGuestOrders, rememberGuestOrder } from './guest-orders.cookie';
import {
  CursorQueryDto,
  OrderDto,
  OrderListDto,
  OrderPageDto,
  PlacedOrderDto,
  PlaceWebOrderDto,
  TrackOrderQueryDto,
} from './order.dto';

@ApiTags('public-orders')
@Controller()
export class PublicOrdersController {
  constructor(
    private readonly place: PlaceOrderUseCase,
    private readonly queries: OrderQueries,
    private readonly streams: OrderStreamQuery,
    private readonly config: AppConfig,
  ) {}

  /** Website checkout (guest or signed in). Prices are recomputed server-side. */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('public/orders')
  @ZodResponse({ status: 201, type: PlacedOrderDto })
  async placeWebOrder(
    @Body() body: PlaceWebOrderDto,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.place.execute({
      source: 'WEB',
      request: body,
      customerId: req.user?.id ?? null,
      locale: preferredLocale(req),
    });
    const trackingToken = result.trackingToken ?? '';
    rememberGuestOrder(req, res, this.config, { code: result.code, token: trackingToken });
    return { order: toOrder(result.order), trackingToken };
  }

  /** Orders remembered in this browser (`sv_orders` cookie). */
  @Public()
  @Get('public/orders/mine')
  @ZodResponse({ status: 200, type: OrderListDto })
  mine(@Req() req: AuthenticatedRequest) {
    return this.queries.forGuest(readGuestOrders(req));
  }

  @Public()
  @Get('public/orders/:code')
  @ZodResponse({ status: 200, type: OrderDto })
  async track(@Param('code') code: string, @Query() query: TrackOrderQueryDto) {
    return toOrder(await this.queries.track(code, query.token));
  }

  /** SSE: `order.updated` events of one guest order. */
  @Public()
  @SkipThrottle()
  @Sse('public/orders/:code/events')
  @ApiProduces('text/event-stream')
  @ApiOkResponse({ description: 'Server-Sent Events stream of the order' })
  async events(
    @Param('code') code: string,
    @Query() query: TrackOrderQueryDto,
  ): Promise<Observable<MessageEvent>> {
    const order = await this.queries.track(code, query.token);
    return this.streams.order(order.id);
  }

  /** Signed-in customer's order history. */
  @Get('me/orders')
  @ZodResponse({ status: 200, type: OrderPageDto })
  myOrders(@CurrentUser() user: AuthUser, @Query() query: CursorQueryDto) {
    return this.queries.forCustomer(user.id, query.cursor, query.limit);
  }
}
