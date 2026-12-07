import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  KitchenSettingsSchema,
  MANAGEMENT_ROLES,
  RestaurantInfoSchema,
  STAFF_ROLES,
  UpdateRestaurantInfoRequestSchema,
} from '@servo/contracts';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Public, Roles } from '@/core/auth/decorators';
import { SettingsService } from '../application/settings.service';

class RestaurantInfoDto extends createZodDto(RestaurantInfoSchema) {}
class UpdateRestaurantInfoDto extends createZodDto(UpdateRestaurantInfoRequestSchema) {}
class KitchenSettingsDto extends createZodDto(KitchenSettingsSchema) {}

@ApiTags('settings')
@Controller()
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  /** Public restaurant info: hours, address, hotline, VAT, delivery fee, reservation slots. */
  @Public()
  @Get('restaurant')
  @ZodResponse({ status: 200, type: RestaurantInfoDto })
  restaurant() {
    return this.settings.getRestaurant();
  }

  @Roles(...STAFF_ROLES)
  @Get('settings/restaurant')
  @ZodResponse({ status: 200, type: RestaurantInfoDto })
  getRestaurant() {
    return this.settings.getRestaurant();
  }

  @Roles(...MANAGEMENT_ROLES)
  @Put('settings/restaurant')
  @ZodResponse({ status: 200, type: RestaurantInfoDto })
  updateRestaurant(@Body() body: UpdateRestaurantInfoDto) {
    return this.settings.updateRestaurant(body);
  }

  @Roles(...STAFF_ROLES)
  @Get('settings/kitchen')
  @ZodResponse({ status: 200, type: KitchenSettingsDto })
  getKitchen() {
    return this.settings.getKitchen();
  }

  @Roles(...MANAGEMENT_ROLES)
  @Put('settings/kitchen')
  @ZodResponse({ status: 200, type: KitchenSettingsDto })
  updateKitchen(@Body() body: KitchenSettingsDto) {
    return this.settings.updateKitchen(body);
  }
}
