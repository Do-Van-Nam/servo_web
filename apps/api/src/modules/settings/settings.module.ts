import { Module } from '@nestjs/common';
import { RESTAURANT_SETTINGS, SETTINGS_REPOSITORY } from './application/settings.port';
import { SettingsService } from './application/settings.service';
import { PrismaSettingsRepository } from './infrastructure/prisma-settings.repository';
import { SettingsController } from './presentation/settings.controller';

@Module({
  controllers: [SettingsController],
  providers: [
    SettingsService,
    { provide: SETTINGS_REPOSITORY, useClass: PrismaSettingsRepository },
    { provide: RESTAURANT_SETTINGS, useExisting: SettingsService },
  ],
  exports: [RESTAURANT_SETTINGS],
})
export class SettingsModule {}
