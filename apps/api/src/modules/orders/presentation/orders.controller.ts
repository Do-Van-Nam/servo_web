import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { KITCHEN_ROLES, Role, STAFF_ROLES } from '@servo/contracts';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser } from '@/core/auth/auth.types';
import { CurrentUser, Roles } from '@/core/auth/decorators';
import { ChangeOrderStatusUseCase } from '../application/change-order-status.use-case';
import { toOrder } from '../application/order.mapper';
import { OrderQueries } from '../application/order-queries';
import { PlaceOrderUseCase } from '../application/place-order.use-case';
import { CreatePosOrderDto, OrderDto, OrderPageDto, OrderQueryDto } from './order.dto';

const SERVING_ROLES = [Role.WAITER, Role.MANAGER, Role.ADMIN] as const;

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly queries: OrderQueries,
    private readonly place: PlaceOrderUseCase,
    private readonly changeStatus: ChangeOrderStatusUseCase,
  ) {}

  @Roles(...STAFF_ROLES)
  @Get()
  @ZodResponse({ status: 200, type: OrderPageDto })
  list(@Query() query: OrderQueryDto) {
    return this.queries.list(query);
  }

  @Roles(...STAFF_ROLES)
  @Get(':id')
  @ZodResponse({ status: 200, type: OrderDto })
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.queries.get(id);
  }

  /** Waiter app (POS) order at a table. */
  @Roles(...SERVING_ROLES)
  @Post()
  @ZodResponse({ status: 201, type: OrderDto })
  async create(@Body() body: CreatePosOrderDto, @CurrentUser() user: AuthUser) {
    const result = await this.place.execute({
      source: 'POS',
      tableId: body.tableId,
      waiterId: user.id,
      lines: body.lines,
    });
    return toOrder(result.order);
  }

  @Roles(...KITCHEN_ROLES)
  @Post(':id/accept')
  @ZodResponse({ status: 201, type: OrderDto })
  async accept(@Param('id', ParseUUIDPipe) id: string) {
    return toOrder(await this.changeStatus.execute(id, 'accept'));
  }

  @Roles(...KITCHEN_ROLES)
  @Post(':id/complete')
  @ZodResponse({ status: 201, type: OrderDto })
  async complete(@Param('id', ParseUUIDPipe) id: string) {
    return toOrder(await this.changeStatus.execute(id, 'complete'));
  }

  @Roles(...SERVING_ROLES)
  @Post(':id/serve')
  @ZodResponse({ status: 201, type: OrderDto })
  async serve(@Param('id', ParseUUIDPipe) id: string) {
    return toOrder(await this.changeStatus.execute(id, 'serve'));
  }

  @Roles(...STAFF_ROLES)
  @Post(':id/cancel')
  @ZodResponse({ status: 201, type: OrderDto })
  async cancel(@Param('id', ParseUUIDPipe) id: string) {
    return toOrder(await this.changeStatus.execute(id, 'cancel'));
  }
}
