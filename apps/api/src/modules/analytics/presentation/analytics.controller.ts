import { Controller, Get, Header, Query, Res } from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import {
  DashboardSummarySchema,
  LiveOrdersSchema,
  MANAGEMENT_ROLES,
  ReportQuerySchema,
  ReportSchema,
  RevenueByHourSchema,
  TableStatusBreakdownSchema,
  TopDishesSchema,
} from '@servo/contracts';
import { type Response } from 'express';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Roles } from '@/core/auth/decorators';
import { DashboardService } from '../application/dashboard.service';
import { ReportsService } from '../application/reports.service';

class DashboardSummaryDto extends createZodDto(DashboardSummarySchema) {}
class RevenueByHourDto extends createZodDto(RevenueByHourSchema) {}
class TopDishesDto extends createZodDto(TopDishesSchema) {}
class LiveOrdersDto extends createZodDto(LiveOrdersSchema) {}
class TableStatusBreakdownDto extends createZodDto(TableStatusBreakdownSchema) {}
class ReportDto extends createZodDto(ReportSchema) {}
class ReportQueryDto extends createZodDto(ReportQuerySchema) {}

@ApiTags('analytics')
@Roles(...MANAGEMENT_ROLES)
@Controller()
export class AnalyticsController {
  constructor(
    private readonly dashboard: DashboardService,
    private readonly reports: ReportsService,
  ) {}

  @Get('dashboard/summary')
  @ZodResponse({ status: 200, type: DashboardSummaryDto })
  summary() {
    return this.dashboard.summary();
  }

  @Get('dashboard/revenue-by-hour')
  @ZodResponse({ status: 200, type: RevenueByHourDto })
  revenueByHour() {
    return this.dashboard.revenueByHour();
  }

  @Get('dashboard/top-dishes')
  @ZodResponse({ status: 200, type: TopDishesDto })
  topDishes() {
    return this.dashboard.topDishes();
  }

  @Get('dashboard/live-orders')
  @ZodResponse({ status: 200, type: LiveOrdersDto })
  liveOrders() {
    return this.dashboard.liveOrders();
  }

  @Get('dashboard/tables')
  @ZodResponse({ status: 200, type: TableStatusBreakdownDto })
  tables() {
    return this.dashboard.tables();
  }

  @Get('reports')
  @ZodResponse({ status: 200, type: ReportDto })
  report(@Query() query: ReportQueryDto) {
    return this.reports.report(query.range);
  }

  @Get('reports/export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  @ApiProduces('text/csv')
  @ApiOkResponse({ description: 'CSV export (UTF-8 with BOM)', schema: { type: 'string' } })
  async exportCsv(
    @Query() query: ReportQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<string> {
    res.setHeader('Content-Disposition', `attachment; filename="servo-report-${query.range}.csv"`);
    return this.reports.csv(query.range);
  }
}
