import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MANAGEMENT_ROLES, type Ok, type Staff, type StaffList } from '@servo/contracts';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser } from '@/core/auth/auth.types';
import { CurrentUser, Roles } from '@/core/auth/decorators';
import {
  CreateStaffUseCase,
  DeleteStaffUseCase,
  ListStaffUseCase,
  RestoreStaffUseCase,
  UpdateStaffUseCase,
} from '../application/staff.use-cases';
import { type StaffMember } from '../domain/staff';
import {
  CreateStaffRequestDto,
  StaffDto,
  StaffListDto,
  StaffOkDto,
  StaffQueryDto,
  UpdateStaffRequestDto,
} from './dto';

const toStaffDto = (m: StaffMember): Staff => ({
  id: m.id,
  name: m.name,
  email: m.email,
  phone: m.phone,
  role: m.role,
  shift: m.shift,
  hasPin: m.pinHash !== null,
  createdAt: m.createdAt.toISOString(),
});

@ApiTags('staff')
@Roles(...MANAGEMENT_ROLES)
@Controller('staff')
export class StaffController {
  constructor(
    private readonly listUseCase: ListStaffUseCase,
    private readonly createUseCase: CreateStaffUseCase,
    private readonly updateUseCase: UpdateStaffUseCase,
    private readonly deleteUseCase: DeleteStaffUseCase,
    private readonly restoreUseCase: RestoreStaffUseCase,
  ) {}

  @Get()
  @ZodResponse({ status: 200, type: StaffListDto })
  async list(@Query() query: StaffQueryDto): Promise<StaffList> {
    return { items: (await this.listUseCase.execute(query)).map(toStaffDto) };
  }

  @Post()
  @ZodResponse({ status: 201, type: StaffDto, description: 'Created; invitation email sent' })
  async create(@CurrentUser() user: AuthUser, @Body() body: CreateStaffRequestDto): Promise<Staff> {
    return toStaffDto(await this.createUseCase.execute(user, body));
  }

  @Patch(':id')
  @ZodResponse({ status: 200, type: StaffDto })
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateStaffRequestDto,
  ): Promise<Staff> {
    return toStaffDto(await this.updateUseCase.execute(user, id, body));
  }

  @Delete(':id')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: StaffOkDto, description: 'Soft-deleted (restorable)' })
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<Ok> {
    await this.deleteUseCase.execute(user, id);
    return { ok: true };
  }

  @Post(':id/restore')
  @ZodResponse({ status: 200, type: StaffDto })
  async restore(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<Staff> {
    return toStaffDto(await this.restoreUseCase.execute(user, id));
  }
}
