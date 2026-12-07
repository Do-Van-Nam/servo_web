import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CreatePaymentRequestSchema,
  OkSchema,
  PaymentSchema,
  Role,
  SendReceiptRequestSchema,
} from '@servo/contracts';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { type AuthUser } from '@/core/auth/auth.types';
import { CurrentUser, Roles } from '@/core/auth/decorators';
import { PaymentsService } from '../application/payments.service';

class PaymentDto extends createZodDto(PaymentSchema) {}
class CreatePaymentDto extends createZodDto(CreatePaymentRequestSchema) {}
class SendReceiptDto extends createZodDto(SendReceiptRequestSchema) {}
class OkDto extends createZodDto(OkSchema) {}

const CASHIER_ROLES = [Role.WAITER, Role.MANAGER, Role.ADMIN] as const;

@ApiTags('payments')
@Roles(...CASHIER_ROLES)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /** Settles every open order of the table; the table becomes FREE. */
  @Post()
  @ZodResponse({ status: 201, type: PaymentDto })
  pay(@Body() body: CreatePaymentDto, @CurrentUser() user: AuthUser) {
    return this.payments.pay(body, user);
  }

  @Get(':id')
  @ZodResponse({ status: 200, type: PaymentDto })
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.payments.get(id);
  }

  /** E-mails the receipt (queued). */
  @Post(':id/send')
  @ZodResponse({ status: 201, type: OkDto })
  async send(@Param('id', ParseUUIDPipe) id: string, @Body() body: SendReceiptDto) {
    await this.payments.sendReceipt(id, body.email);
    return { ok: true as const };
  }
}
