import { Module } from '@nestjs/common';
import { OrdersModule } from '@/modules/orders/orders.module';
import { QR_TABLE_LOOKUP } from './application/qr.port';
import { QrService } from './application/qr.service';
import { PrismaQrTableLookup } from './infrastructure/prisma-qr-table.lookup';
import { QrController } from './presentation/qr.controller';

@Module({
  imports: [OrdersModule],
  controllers: [QrController],
  providers: [QrService, { provide: QR_TABLE_LOOKUP, useClass: PrismaQrTableLookup }],
})
export class QrModule {}
