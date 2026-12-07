import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  Sse,
} from '@nestjs/common';
import { ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import {
  type NotificationPrefs,
  type Ok,
  type Paginated,
  type Notification,
  type UnreadCount,
  type VapidKey,
} from '@servo/contracts';
import { type Request } from 'express';
import { ZodResponse } from 'nestjs-zod';
import { type Observable } from 'rxjs';
import { type AuthUser } from '@/core/auth/auth.types';
import { CurrentUser, Public } from '@/core/auth/decorators';
import { RealtimeService, type SseMessage, Topics } from '@/core/realtime/realtime.service';
import {
  NotificationInbox,
  NotificationPreferences,
  PushSubscriptions,
} from '../application/notification.use-cases';
import { toNotificationDto } from '../application/notification.presenter';
import {
  NotificationOkDto,
  NotificationPageDto,
  NotificationPrefsDto,
  NotificationQueryDto,
  PushSubscriptionRequestDto,
  UnreadCountDto,
  UnsubscribePushRequestDto,
  VapidKeyDto,
} from './dto';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly inbox: NotificationInbox,
    private readonly realtime: RealtimeService,
  ) {}

  @Get()
  @ZodResponse({ status: 200, type: NotificationPageDto })
  async list(
    @CurrentUser() user: AuthUser,
    @Query() query: NotificationQueryDto,
  ): Promise<Paginated<Notification>> {
    const page = await this.inbox.list(user.id, query);
    return { items: page.items.map(toNotificationDto), nextCursor: page.nextCursor };
  }

  @Get('unread-count')
  @ZodResponse({ status: 200, type: UnreadCountDto })
  async unreadCount(@CurrentUser() user: AuthUser): Promise<UnreadCount> {
    return { count: await this.inbox.unreadCount(user.id) };
  }

  @Post('read-all')
  @ZodResponse({ status: 200, type: UnreadCountDto })
  async readAll(@CurrentUser() user: AuthUser): Promise<UnreadCount> {
    return { count: await this.inbox.markAllRead(user.id) };
  }

  @Post(':id/read')
  @ZodResponse({ status: 200, type: UnreadCountDto })
  async read(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<UnreadCount> {
    return { count: await this.inbox.markRead(user.id, id) };
  }

  /** SSE: `notification.created` events for the signed-in user (cookie auth). */
  @SkipThrottle()
  @ApiExcludeEndpoint()
  @Sse('events')
  events(@CurrentUser() user: AuthUser): Observable<SseMessage> {
    return this.realtime.stream([Topics.user(user.id)]);
  }
}

@ApiTags('notifications')
@Controller('me/notification-prefs')
export class NotificationPrefsController {
  constructor(private readonly prefs: NotificationPreferences) {}

  @Get()
  @ZodResponse({ status: 200, type: NotificationPrefsDto })
  async get(@CurrentUser() user: AuthUser): Promise<NotificationPrefs> {
    return { items: await this.prefs.get(user.id) };
  }

  @Put()
  @ZodResponse({ status: 200, type: NotificationPrefsDto })
  async update(
    @CurrentUser() user: AuthUser,
    @Body() body: NotificationPrefsDto,
  ): Promise<NotificationPrefs> {
    return { items: await this.prefs.update(user.id, body.items) };
  }
}

@ApiTags('push')
@Controller('push')
export class PushController {
  constructor(private readonly subscriptions: PushSubscriptions) {}

  @Public()
  @Get('vapid-public-key')
  @ZodResponse({ status: 200, type: VapidKeyDto })
  vapidPublicKey(): VapidKey {
    return this.subscriptions.vapidKey();
  }

  @Post('subscriptions')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: NotificationOkDto })
  async subscribe(
    @CurrentUser() user: AuthUser,
    @Body() body: PushSubscriptionRequestDto,
    @Req() req: Request,
  ): Promise<Ok> {
    await this.subscriptions.subscribe(user.id, body, req.get('user-agent') ?? null);
    return { ok: true };
  }

  @Delete('subscriptions')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: NotificationOkDto })
  async unsubscribe(
    @CurrentUser() user: AuthUser,
    @Body() body: UnsubscribePushRequestDto,
  ): Promise<Ok> {
    await this.subscriptions.unsubscribe(user.id, body.endpoint);
    return { ok: true };
  }
}
