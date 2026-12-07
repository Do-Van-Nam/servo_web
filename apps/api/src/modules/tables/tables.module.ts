import { Module } from '@nestjs/common';
import { OrdersModule } from '@/modules/orders/orders.module';
import { QR_RENDERER, TABLES_REPOSITORY } from './application/tables.port';
import { TablesService } from './application/tables.service';
import { PrismaTablesRepository } from './infrastructure/prisma-tables.repository';
import { QrcodeSvgRenderer } from './infrastructure/qrcode-svg.renderer';
import { TablesController } from './presentation/tables.controller';

@Module({
  imports: [OrdersModule],
  controllers: [TablesController],
  providers: [
    TablesService,
    { provide: TABLES_REPOSITORY, useClass: PrismaTablesRepository },
    { provide: QR_RENDERER, useClass: QrcodeSvgRenderer },
  ],
})
export class TablesModule {}
