import {
  CreatePosOrderRequestSchema,
  CursorQuerySchema,
  OrderQuerySchema,
  OrderSchema,
  paginated,
  PlacedOrderSchema,
  PlaceWebOrderRequestSchema,
  TrackOrderQuerySchema,
} from '@servo/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class OrderDto extends createZodDto(OrderSchema) {}
export class OrderListDto extends createZodDto(z.array(OrderSchema)) {}
export class OrderPageDto extends createZodDto(paginated(OrderSchema)) {}
export class OrderQueryDto extends createZodDto(OrderQuerySchema) {}
export class CursorQueryDto extends createZodDto(CursorQuerySchema) {}
export class CreatePosOrderDto extends createZodDto(CreatePosOrderRequestSchema) {}
export class PlaceWebOrderDto extends createZodDto(PlaceWebOrderRequestSchema) {}
export class PlacedOrderDto extends createZodDto(PlacedOrderSchema) {}
export class TrackOrderQueryDto extends createZodDto(TrackOrderQuerySchema) {}
