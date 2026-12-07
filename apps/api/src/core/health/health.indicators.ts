import { Inject, Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { type Redis } from 'ioredis';
import { PrismaService } from '@/core/database/prisma.service';
import { REDIS } from '@/core/redis/redis.module';

const CHECK_TIMEOUT_MS = 1_500;

async function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error('timeout'));
        }, CHECK_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

@Injectable()
export class HealthIndicators {
  constructor(
    private readonly indicator: HealthIndicatorService,
    private readonly prisma: PrismaService,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async database() {
    const session = this.indicator.check('database');
    try {
      await withTimeout(this.prisma.$queryRaw`SELECT 1`);
      return session.up();
    } catch (error) {
      return session.down({ message: (error as Error).message });
    }
  }

  async redisPing() {
    const session = this.indicator.check('redis');
    try {
      await withTimeout(this.redis.ping());
      return session.up();
    } catch (error) {
      return session.down({ message: (error as Error).message, status_: this.redis.status });
    }
  }
}
