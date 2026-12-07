import { AnalyticsModule } from './analytics/analytics.module';
import { EventsModule } from './events/events.module';
import { MenuModule } from './menu/menu.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { QrModule } from './qr/qr.module';
import { ReservationsModule } from './reservations/reservations.module';
import { SettingsModule } from './settings/settings.module';
import { TablesModule } from './tables/tables.module';
import { UploadsModule } from './uploads/uploads.module';
import { AuthModule } from './auth/auth.module';
import { NotificationsModule } from './notifications/notifications.module';
import { StaffModule } from './staff/staff.module';

/**
 * Every feature module of the API. `pnpm gen:feature` appends new modules here.
 * Keep one entry per line.
 */
export const FEATURE_MODULES = [
  NotificationsModule,
  AuthModule,
  StaffModule,
  SettingsModule,
  MenuModule,
  UploadsModule,
  OrdersModule,
  TablesModule,
  QrModule,
  PaymentsModule,
  ReservationsModule,
  AnalyticsModule,
  EventsModule,
];
