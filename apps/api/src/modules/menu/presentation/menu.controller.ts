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
import { ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import {
  CategorySchema,
  CreateDishRequestSchema,
  DishQuerySchema,
  DishSchema,
  MANAGEMENT_ROLES,
  paginated,
  UpdateDishRequestSchema,
  UpdateStockRequestSchema,
} from '@servo/contracts';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { z } from 'zod';
import { Public, Roles } from '@/core/auth/decorators';
import { MenuService } from '../application/menu.service';

class CategoryListDto extends createZodDto(z.array(CategorySchema)) {}
class DishDto extends createZodDto(DishSchema) {}
class DishPageDto extends createZodDto(paginated(DishSchema)) {}
class DishQueryDto extends createZodDto(DishQuerySchema) {}
class CreateDishDto extends createZodDto(CreateDishRequestSchema) {}
class UpdateDishDto extends createZodDto(UpdateDishRequestSchema) {}
class UpdateStockDto extends createZodDto(UpdateStockRequestSchema) {}

@ApiTags('menu')
@Controller()
export class MenuController {
  constructor(private readonly menu: MenuService) {}

  @Public()
  @Get('categories')
  @ZodResponse({ status: 200, type: CategoryListDto })
  categories() {
    return this.menu.categories();
  }

  @Public()
  @Get('dishes')
  @ZodResponse({ status: 200, type: DishPageDto })
  dishes(@Query() query: DishQueryDto) {
    return this.menu.dishes(query);
  }

  @Public()
  @Get('dishes/:id')
  @ZodResponse({ status: 200, type: DishDto })
  dish(@Param('id', ParseUUIDPipe) id: string) {
    return this.menu.dish(id);
  }

  @Roles(...MANAGEMENT_ROLES)
  @Post('dishes')
  @ZodResponse({ status: 201, type: DishDto })
  create(@Body() body: CreateDishDto) {
    return this.menu.create(body);
  }

  @Roles(...MANAGEMENT_ROLES)
  @Patch('dishes/:id')
  @ZodResponse({ status: 200, type: DishDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateDishDto) {
    return this.menu.update(id, body);
  }

  @Roles(...MANAGEMENT_ROLES)
  @Patch('dishes/:id/stock')
  @ZodResponse({ status: 200, type: DishDto })
  stock(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateStockDto) {
    return this.menu.setStock(id, body.inStock);
  }

  @Roles(...MANAGEMENT_ROLES)
  @Delete('dishes/:id')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Soft-deleted; restore within the undo window' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.menu.remove(id);
  }

  @Roles(...MANAGEMENT_ROLES)
  @Post('dishes/:id/restore')
  @ZodResponse({ status: 201, type: DishDto })
  restore(@Param('id', ParseUUIDPipe) id: string) {
    return this.menu.restore(id);
  }
}
