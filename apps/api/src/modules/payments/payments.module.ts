import { Module } from '@nestjs/common';
import { OrdersModule } from '@/modules/orders/orders.module';
import { SettingsModule } from '@/modules/settings/settings.module';
import { PAYMENTS_REPOSITORY } from './application/payments.port';
import { PaymentsService } from './application/payments.service';
import { PrismaPaymentsRepository } from './infrastructure/prisma-payments.repository';
import { PaymentsController } from './presentation/payments.controller';

@Module({
  imports: [OrdersModule, SettingsModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    { provide: PAYMENTS_REPOSITORY, useClass: PrismaPaymentsRepository },
  ],
})
export class PaymentsModule {}
