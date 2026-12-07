import {
  NotificationPrefsSchema,
  NotificationQuerySchema,
  NotificationSchema,
  OkSchema,
  paginated,
  PushSubscriptionRequestSchema,
  UnreadCountSchema,
  UnsubscribePushRequestSchema,
  VapidKeySchema,
} from '@servo/contracts';
import { createZodDto } from 'nestjs-zod';

export class NotificationQueryDto extends createZodDto(NotificationQuerySchema) {}
export class NotificationPageDto extends createZodDto(paginated(NotificationSchema)) {}
export class UnreadCountDto extends createZodDto(UnreadCountSchema) {}
export class NotificationPrefsDto extends createZodDto(NotificationPrefsSchema) {}
export class VapidKeyDto extends createZodDto(VapidKeySchema) {}
export class PushSubscriptionRequestDto extends createZodDto(PushSubscriptionRequestSchema) {}
export class UnsubscribePushRequestDto extends createZodDto(UnsubscribePushRequestSchema) {}
export class NotificationOkDto extends createZodDto(OkSchema) {}
