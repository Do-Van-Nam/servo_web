import { Injectable } from '@nestjs/common';
import { PrismaService, TransactionHost } from './prisma.service';
import { type UnitOfWork } from './unit-of-work';

@Injectable()
export class PrismaUnitOfWork implements UnitOfWork {
  constructor(
    private readonly prisma: PrismaService,
    private readonly host: TransactionHost,
  ) {}

  run<T>(work: () => Promise<T>): Promise<T> {
    // Nested calls reuse the outer transaction.
    if (this.host.inTransaction) return work();
    return this.prisma.$transaction((tx) => this.host.runWith(tx, work));
  }
}
