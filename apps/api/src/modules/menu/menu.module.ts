import { Module } from '@nestjs/common';
import { MenuService } from './application/menu.service';
import { MENU_REPOSITORY } from './application/menu.port';
import { PrismaMenuRepository } from './infrastructure/prisma-menu.repository';
import { MenuController } from './presentation/menu.controller';

@Module({
  controllers: [MenuController],
  providers: [MenuService, { provide: MENU_REPOSITORY, useClass: PrismaMenuRepository }],
})
export class MenuModule {}
