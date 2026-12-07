import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import {
  BillSchema,
  CreateTableRequestSchema,
  MANAGEMENT_ROLES,
  STAFF_ROLES,
  TableSchema,
  UpdateTableRequestSchema,
} from '@servo/contracts';
import { type Response } from 'express';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { z } from 'zod';
import { Roles } from '@/core/auth/decorators';
import { RequestBillUseCase } from '@/modules/orders/application/request-bill.use-case';
import { TableBillService } from '@/modules/orders/application/table-bill.service';
import { TablesService } from '../application/tables.service';

class TableDto extends createZodDto(TableSchema) {}
class TableListDto extends createZodDto(z.array(TableSchema)) {}
class CreateTableDto extends createZodDto(CreateTableRequestSchema) {}
class UpdateTableDto extends createZodDto(UpdateTableRequestSchema) {}
class BillDto extends createZodDto(BillSchema) {}

@ApiTags('tables')
@Controller('tables')
export class TablesController {
  constructor(
    private readonly tables: TablesService,
    private readonly bills: TableBillService,
    private readonly requestBill: RequestBillUseCase,
  ) {}

  @Roles(...STAFF_ROLES)
  @Get()
  @ZodResponse({ status: 200, type: TableListDto })
  list() {
    return this.tables.list();
  }

  @Roles(...MANAGEMENT_ROLES)
  @Post()
  @ZodResponse({ status: 201, type: TableDto })
  create(@Body() body: CreateTableDto) {
    return this.tables.create(body);
  }

  @Roles(...MANAGEMENT_ROLES)
  @Patch(':id')
  @ZodResponse({ status: 200, type: TableDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateTableDto) {
    return this.tables.update(id, body);
  }

  @Roles(...MANAGEMENT_ROLES)
  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Soft-deleted; restore within the undo window' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.tables.remove(id);
  }

  @Roles(...MANAGEMENT_ROLES)
  @Post(':id/restore')
  @ZodResponse({ status: 201, type: TableDto })
  restore(@Param('id', ParseUUIDPipe) id: string) {
    return this.tables.restore(id);
  }

  @Roles(...STAFF_ROLES)
  @Get(':id/bill')
  @ZodResponse({ status: 200, type: BillDto })
  bill(@Param('id', ParseUUIDPipe) id: string) {
    return this.bills.bill(id);
  }

  @Roles(...STAFF_ROLES)
  @Post(':id/request-bill')
  @ZodResponse({ status: 201, type: BillDto })
  async requestTableBill(@Param('id', ParseUUIDPipe) id: string) {
    await this.requestBill.execute(id);
    return this.bills.bill(id);
  }

  /** Printable QR (SVG) pointing to `/t/<qrToken>`. */
  @Roles(...MANAGEMENT_ROLES)
  @Get(':id/qr.svg')
  @Header('Cache-Control', 'no-store')
  @ApiProduces('image/svg+xml')
  @ApiOkResponse({ description: 'SVG image', schema: { type: 'string' } })
  async qrSvg(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<string> {
    const { name, svg } = await this.tables.qrSvg(id);
    res.type('image/svg+xml');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="servo-table-${name.replace(/[^\w-]/g, '')}.svg"`,
    );
    return svg;
  }

  @Roles(...MANAGEMENT_ROLES)
  @Post(':id/rotate-qr')
  @ZodResponse({ status: 201, type: TableDto })
  rotateQr(@Param('id', ParseUUIDPipe) id: string) {
    return this.tables.rotateQr(id);
  }
}
