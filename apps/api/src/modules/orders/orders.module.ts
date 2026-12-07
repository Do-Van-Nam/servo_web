import { Module } from '@nestjs/common';
import { SettingsModule } from '@/modules/settings/settings.module';
import { CallStaffUseCase } from './application/call-staff.use-case';
import { ChangeOrderStatusUseCase } from './application/change-order-status.use-case';
import { FlagLateOrdersUseCase } from './application/flag-late-orders.use-case';
import { OrderEventsPublisher } from './application/order-events';
import { OrderQueries } from './application/order-queries';
import { OrderStreamQuery } from './application/order-stream.query';
import { LATE_ORDER_LEDGER, ORDERS_REPOSITORY } from './application/orders.port';
import { PlaceOrderUseCase } from './application/place-order.use-case';
import { RequestBillUseCase } from './application/request-bill.use-case';
import { TableBillService } from './application/table-bill.service';
import { LateOrdersScheduler } from './infrastructure/late-orders.scheduler';
import { PrismaOrdersRepository } from './infrastructure/prisma-orders.repository';
import { RedisLateOrderLedger } from './infrastructure/redis-late-order.ledger';
import { OrdersController } from './presentation/orders.controller';
import { PublicOrdersController } from './presentation/public-orders.controller';

@Module({
  imports: [SettingsModule],
  controllers: [OrdersController, PublicOrdersController],
  providers: [
    { provide: ORDERS_REPOSITORY, useClass: PrismaOrdersRepository },
    { provide: LATE_ORDER_LEDGER, useClass: RedisLateOrderLedger },
    OrderEventsPublisher,
    PlaceOrderUseCase,
    ChangeOrderStatusUseCase,
    OrderQueries,
    OrderStreamQuery,
    TableBillService,
    RequestBillUseCase,
    CallStaffUseCase,
    FlagLateOrdersUseCase,
    LateOrdersScheduler,
  ],
  exports: [
    PlaceOrderUseCase,
    TableBillService,
    RequestBillUseCase,
    CallStaffUseCase,
    OrderStreamQuery,
    OrderEventsPublisher,
  ],
})
export class OrdersModule {}
