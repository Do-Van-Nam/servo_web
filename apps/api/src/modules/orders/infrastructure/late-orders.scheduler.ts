import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AppConfig } from '@/core/config/app-config';
import { FlagLateOrdersUseCase } from '../application/flag-late-orders.use-case';

/** Every minute (only in processes running workers) scan for late kitchen orders. */
@Injectable()
export class LateOrdersScheduler {
  private readonly logger = new Logger(LateOrdersScheduler.name);
  private running = false;

  constructor(
    private readonly config: AppConfig,
    private readonly flagLate: FlagLateOrdersUseCase,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE, { name: 'flag-late-orders' })
  async tick(): Promise<void> {
    if (!this.config.env.RUN_WORKERS || this.running) return;
    this.running = true;
    try {
      const flagged = await this.flagLate.execute();
      if (flagged > 0) this.logger.log(`flagged ${flagged} late order(s)`);
    } catch (error) {
      this.logger.warn(`late order scan failed: ${(error as Error).message}`);
    } finally {
      this.running = false;
    }
  }
}
