import { Module } from '@nestjs/common';
import { AccessTokenService } from '@/core/auth/access-token.service';
import { AppConfig } from '@/core/config/app-config';
import {
  ACCESS_TOKEN_ISSUER,
  AUTH_MAILER,
  AUTH_SETTINGS,
  type AuthSettings,
} from './application/ports';
import { SessionIssuer } from './application/session-issuer';
import {
  GetMeUseCase,
  ListSessionsUseCase,
  RevokeSessionUseCase,
  UpdateProfileUseCase,
} from './application/use-cases/account.use-case';
import {
  ResendVerificationUseCase,
  VerifyEmailUseCase,
} from './application/use-cases/email-verification.use-case';
import { LoginUseCase, PinLoginUseCase } from './application/use-cases/login.use-case';
import { LogoutUseCase } from './application/use-cases/logout.use-case';
import {
  ChangePasswordUseCase,
  ForgotPasswordUseCase,
  ResetPasswordUseCase,
} from './application/use-cases/password.use-case';
import { RefreshUseCase } from './application/use-cases/refresh.use-case';
import { RegisterUseCase } from './application/use-cases/register.use-case';
import { VerificationLinks } from './application/verification-links';
import {
  SESSION_REPOSITORY,
  USER_REPOSITORY,
  VERIFICATION_TOKEN_REPOSITORY,
} from './domain/repositories';
import { MailAuthMailer } from './infrastructure/auth-mailer';
import { PrismaSessionRepository } from './infrastructure/prisma-session.repository';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';
import { PrismaVerificationTokenRepository } from './infrastructure/prisma-verification-token.repository';
import { AuthCookies } from './presentation/auth-cookies';
import { AuthController } from './presentation/auth.controller';

@Module({
  controllers: [AuthController],
  providers: [
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: SESSION_REPOSITORY, useClass: PrismaSessionRepository },
    { provide: VERIFICATION_TOKEN_REPOSITORY, useClass: PrismaVerificationTokenRepository },
    { provide: ACCESS_TOKEN_ISSUER, useExisting: AccessTokenService },
    { provide: AUTH_MAILER, useClass: MailAuthMailer },
    {
      provide: AUTH_SETTINGS,
      inject: [AppConfig],
      useFactory: (config: AppConfig): AuthSettings => ({
        refreshTokenTtlDays: config.env.REFRESH_TOKEN_TTL_DAYS,
      }),
    },
    SessionIssuer,
    VerificationLinks,
    AuthCookies,
    RegisterUseCase,
    LoginUseCase,
    PinLoginUseCase,
    RefreshUseCase,
    LogoutUseCase,
    VerifyEmailUseCase,
    ResendVerificationUseCase,
    ForgotPasswordUseCase,
    ResetPasswordUseCase,
    ChangePasswordUseCase,
    GetMeUseCase,
    UpdateProfileUseCase,
    ListSessionsUseCase,
    RevokeSessionUseCase,
  ],
})
export class AuthModule {}
