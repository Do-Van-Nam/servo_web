import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { SentryModule } from '@sentry/nestjs/setup';
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod';
import { AuthCoreModule } from '@/core/auth/auth-core.module';
import { AuthGuard } from '@/core/auth/auth.guard';
import { RolesGuard } from '@/core/auth/roles.guard';
import { CacheModule } from '@/core/cache/cache.module';
import { AppConfig } from '@/core/config/app-config';
import { ConfigModule } from '@/core/config/config.module';
import { CryptoModule } from '@/core/crypto/crypto.module';
import { DatabaseModule } from '@/core/database/database.module';
import { ProblemDetailsFilter } from '@/core/errors/problem-details.filter';
import { HealthModule } from '@/core/health/health.module';
import { LoggerModule } from '@/core/logger/logger.module';
import { MailModule } from '@/core/mail/mail.module';
import { QueueModule } from '@/core/queue/queue.module';
import { RealtimeModule } from '@/core/realtime/realtime.module';
import { RedisModule } from '@/core/redis/redis.module';
import { CsrfGuard } from '@/core/security/csrf.guard';
import { SecurityModule } from '@/core/security/security.module';
import { StorageModule } from '@/core/storage/storage.module';
import { FEATURE_MODULES } from '@/modules/feature-modules';

@Module({
  imports: [
    SentryModule.forRoot(),
    ConfigModule,
    LoggerModule,
    ThrottlerModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({
        throttlers: [{ name: 'default', ttl: 60_000, limit: config.env.THROTTLE_LIMIT }],
        skipIf: () => !config.env.THROTTLE_ENABLED,
      }),
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    RedisModule,
    CacheModule,
    QueueModule,
    RealtimeModule,
    MailModule,
    StorageModule,
    SecurityModule,
    CryptoModule,
    AuthCoreModule,
    HealthModule,
    ...FEATURE_MODULES,
  ],
  providers: [
    // Guards run in registration order: rate limit → authenticate → authorize → CSRF.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: AuthGuard },
    { provide: APP_GUARD, useExisting: RolesGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class AppModule {}
