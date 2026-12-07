import { Module } from '@nestjs/common';
import { SettingsModule } from '@/modules/settings/settings.module';
import { ANALYTICS_REPOSITORY } from './application/analytics.port';
import { DashboardService } from './application/dashboard.service';
import { ReportsService } from './application/reports.service';
import { PrismaAnalyticsRepository } from './infrastructure/prisma-analytics.repository';
import { AnalyticsController } from './presentation/analytics.controller';

@Module({
  imports: [SettingsModule],
  controllers: [AnalyticsController],
  providers: [
    DashboardService,
    ReportsService,
    { provide: ANALYTICS_REPOSITORY, useClass: PrismaAnalyticsRepository },
  ],
})
export class AnalyticsModule {}
