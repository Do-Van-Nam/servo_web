import {
  CreateStaffRequestSchema,
  OkSchema,
  StaffListSchema,
  StaffQuerySchema,
  StaffSchema,
  UpdateStaffRequestSchema,
} from '@servo/contracts';
import { createZodDto } from 'nestjs-zod';

export class StaffQueryDto extends createZodDto(StaffQuerySchema) {}
export class CreateStaffRequestDto extends createZodDto(CreateStaffRequestSchema) {}
export class UpdateStaffRequestDto extends createZodDto(UpdateStaffRequestSchema) {}
export class StaffDto extends createZodDto(StaffSchema) {}
export class StaffListDto extends createZodDto(StaffListSchema) {}
export class StaffOkDto extends createZodDto(OkSchema) {}
