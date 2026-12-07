import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppConfig } from '@/core/config/app-config';
import { type Prisma, PrismaClient } from '@/generated/prisma/client';

/** Client usable both outside and inside an interactive transaction. */
export type DbClient = Prisma.TransactionClient;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: AppConfig) {
    super({ adapter: new PrismaPg({ connectionString: config.env.DATABASE_URL }) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log('Database connection closed');
  }
}

/**
 * Holds the transaction client of the current async context so repositories
 * transparently join a `UnitOfWork.run()` without passing `tx` around.
 */
@Injectable()
export class TransactionHost {
  private readonly storage = new AsyncLocalStorage<DbClient>();

  constructor(private readonly prisma: PrismaService) {}

  /** Transaction client when inside `UnitOfWork.run()`, the root client otherwise. */
  get client(): DbClient {
    return this.storage.getStore() ?? this.prisma;
  }

  get inTransaction(): boolean {
    return this.storage.getStore() !== undefined;
  }

  runWith<T>(tx: DbClient, work: () => Promise<T>): Promise<T> {
    return this.storage.run(tx, work);
  }
}
