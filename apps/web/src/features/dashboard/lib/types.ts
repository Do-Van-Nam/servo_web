import type {
  DashboardSummaryDtoOutput,
  LiveOrdersDtoOutput,
  RevenueByHourDtoOutput,
  TableStatusBreakdownDtoOutput,
  TopDishesDtoOutput,
} from '@servo/api-client';

export interface DashboardData {
  summary: DashboardSummaryDtoOutput;
  revenueByHour: RevenueByHourDtoOutput;
  liveOrders: LiveOrdersDtoOutput;
  tables: TableStatusBreakdownDtoOutput;
  topDishes: TopDishesDtoOutput;
}
