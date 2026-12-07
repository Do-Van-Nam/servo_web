import { Global, Module } from '@nestjs/common';
import { PrismaUnitOfWork } from './prisma-unit-of-work';
import { PrismaService, TransactionHost } from './prisma.service';
import { UNIT_OF_WORK } from './unit-of-work';

@Global()
@Module({
  providers: [
    PrismaService,
    TransactionHost,
    { provide: UNIT_OF_WORK, useClass: PrismaUnitOfWork },
  ],
  exports: [PrismaService, TransactionHost, UNIT_OF_WORK],
})
export class DatabaseModule {}
