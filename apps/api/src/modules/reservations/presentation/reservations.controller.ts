import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  AvailabilityQuerySchema,
  AvailabilitySchema,
  CreateReservationRequestSchema,
  paginated,
  ReservationQuerySchema,
  ReservationSchema,
  STAFF_ROLES,
  UpdateReservationStatusRequestSchema,
} from '@servo/contracts';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { type AuthenticatedRequest } from '@/core/auth/auth.types';
import { Public, Roles } from '@/core/auth/decorators';
import { ReservationsService } from '../application/reservations.service';

class AvailabilityQueryDto extends createZodDto(AvailabilityQuerySchema) {}
class AvailabilityDto extends createZodDto(AvailabilitySchema) {}
class CreateReservationDto extends createZodDto(CreateReservationRequestSchema) {}
class ReservationDto extends createZodDto(ReservationSchema) {}
class ReservationPageDto extends createZodDto(paginated(ReservationSchema)) {}
class ReservationQueryDto extends createZodDto(ReservationQuerySchema) {}
class UpdateReservationStatusDto extends createZodDto(UpdateReservationStatusRequestSchema) {}

@ApiTags('reservations')
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Public()
  @Get('availability')
  @ZodResponse({ status: 200, type: AvailabilityDto })
  availability(@Query() query: AvailabilityQueryDto) {
    return this.reservations.availability(query);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  @ZodResponse({ status: 201, type: ReservationDto })
  create(@Body() body: CreateReservationDto, @Req() req: AuthenticatedRequest) {
    return this.reservations.create(body, req.user?.id ?? null);
  }

  @Roles(...STAFF_ROLES)
  @Get()
  @ZodResponse({ status: 200, type: ReservationPageDto })
  list(@Query() query: ReservationQueryDto) {
    return this.reservations.list(query);
  }

  @Roles(...STAFF_ROLES)
  @Patch(':id/status')
  @ZodResponse({ status: 200, type: ReservationDto })
  updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateReservationStatusDto) {
    return this.reservations.updateStatus(id, body.status);
  }
}
