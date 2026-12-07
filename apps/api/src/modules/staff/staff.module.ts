import { Module } from '@nestjs/common';
import { PinPolicy } from './application/pin-policy';
import { STAFF_MAILER } from './application/ports';
import {
  CreateStaffUseCase,
  DeleteStaffUseCase,
  ListStaffUseCase,
  RestoreStaffUseCase,
  UpdateStaffUseCase,
} from './application/staff.use-cases';
import { STAFF_REPOSITORY } from './domain/staff.repository';
import { PrismaStaffRepository } from './infrastructure/prisma-staff.repository';
import { MailStaffMailer } from './infrastructure/staff-mailer';
import { StaffController } from './presentation/staff.controller';

@Module({
  controllers: [StaffController],
  providers: [
    { provide: STAFF_REPOSITORY, useClass: PrismaStaffRepository },
    { provide: STAFF_MAILER, useClass: MailStaffMailer },
    PinPolicy,
    ListStaffUseCase,
    CreateStaffUseCase,
    UpdateStaffUseCase,
    DeleteStaffUseCase,
    RestoreStaffUseCase,
  ],
})
export class StaffModule {}
