import { Module } from '@nestjs/common';
import { SettingsModule } from '@/modules/settings/settings.module';
import { RESERVATIONS_REPOSITORY, SMS_SENDER } from './application/reservations.port';
import { ReservationsService } from './application/reservations.service';
import { LogSmsSender } from './infrastructure/log-sms.sender';
import { PrismaReservationsRepository } from './infrastructure/prisma-reservations.repository';
import { ReservationsController } from './presentation/reservations.controller';

@Module({
  imports: [SettingsModule],
  controllers: [ReservationsController],
  providers: [
    ReservationsService,
    { provide: RESERVATIONS_REPOSITORY, useClass: PrismaReservationsRepository },
    { provide: SMS_SENDER, useClass: LogSmsSender },
  ],
})
export class ReservationsModule {}
