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
  Req,
  Res,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  AUTH_COOKIES,
  type AuthResponse,
  type CsrfResponse,
  ErrorCode,
  type Ok,
  RefreshRequestSchema,
  type RefreshResponse,
  type Session,
  type TokenAuthResponse,
  type User,
} from '@servo/contracts';
import { type Request, type Response } from 'express';
import { ZodResponse } from 'nestjs-zod';
import { type AuthenticatedRequest, type AuthUser } from '@/core/auth/auth.types';
import { CurrentUser, Public } from '@/core/auth/decorators';
import { AppError } from '@/core/errors/app-error';
import { type ClientInfo, type IssuedSession } from '../application/ports';
import {
  GetMeUseCase,
  ListSessionsUseCase,
  RevokeSessionUseCase,
  UpdateProfileUseCase,
} from '../application/use-cases/account.use-case';
import {
  ResendVerificationUseCase,
  VerifyEmailUseCase,
} from '../application/use-cases/email-verification.use-case';
import { LoginUseCase, PinLoginUseCase } from '../application/use-cases/login.use-case';
import { LogoutUseCase } from '../application/use-cases/logout.use-case';
import {
  ChangePasswordUseCase,
  ForgotPasswordUseCase,
  ResetPasswordUseCase,
} from '../application/use-cases/password.use-case';
import { RefreshUseCase } from '../application/use-cases/refresh.use-case';
import { RegisterUseCase } from '../application/use-cases/register.use-case';
import { AuthCookies } from './auth-cookies';
import {
  AuthResponseDto,
  ChangePasswordRequestDto,
  CsrfResponseDto,
  EmailRequestDto,
  LoginRequestDto,
  OkDto,
  PinLoginRequestDto,
  RefreshRequestDto,
  RefreshResponseDto,
  RegisterRequestDto,
  ResetPasswordRequestDto,
  SessionDto,
  TokenAuthResponseDto,
  TokenRequestDto,
  UpdateProfileRequestDto,
  UserDto,
} from './dto';
import { toSessionDto, toUserDto } from './presenters';

/** Stricter limits for credential-guessing and mail-sending endpoints. */
const STRICT = { default: { limit: 10, ttl: 60_000 } };
const MAIL = { default: { limit: 5, ttl: 60_000 } };
const OK: Ok = { ok: true };

const clientOf = (req: Request): ClientInfo => ({
  userAgent: req.get('user-agent') ?? null,
  ip: req.ip ?? null,
});

const authResponse = (issued: IssuedSession): AuthResponse => ({
  user: toUserDto(issued.user),
  accessTokenExpiresAt: issued.accessTokenExpiresAt.toISOString(),
});

const refreshCookieOf = (req: Request): string | undefined =>
  (req.cookies as Record<string, string | undefined> | undefined)?.[AUTH_COOKIES.refresh];

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly cookies: AuthCookies,
    private readonly registerUseCase: RegisterUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly pinLoginUseCase: PinLoginUseCase,
    private readonly refreshUseCase: RefreshUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly verifyEmailUseCase: VerifyEmailUseCase,
    private readonly resendVerificationUseCase: ResendVerificationUseCase,
    private readonly forgotPasswordUseCase: ForgotPasswordUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
    private readonly getMeUseCase: GetMeUseCase,
    private readonly updateProfileUseCase: UpdateProfileUseCase,
    private readonly listSessionsUseCase: ListSessionsUseCase,
    private readonly revokeSessionUseCase: RevokeSessionUseCase,
  ) {}

  @Public()
  @Throttle(STRICT)
  @Post('register')
  @ZodResponse({ status: 201, type: AuthResponseDto, description: 'Account created and signed in' })
  async register(
    @Body() body: RegisterRequestDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const issued = await this.registerUseCase.execute(body, clientOf(req));
    this.cookies.setSession(res, issued);
    return authResponse(issued);
  }

  @Public()
  @Throttle(STRICT)
  @Post('login')
  @ZodResponse({ status: 200, type: AuthResponseDto, description: 'Signed in (cookies set)' })
  async login(
    @Body() body: LoginRequestDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const issued = await this.loginUseCase.execute(body, clientOf(req));
    this.cookies.setSession(res, issued);
    return authResponse(issued);
  }

  @Public()
  @Throttle(STRICT)
  @Post('pin-login')
  @ZodResponse({ status: 200, type: TokenAuthResponseDto, description: 'Staff app sign-in' })
  async pinLogin(
    @Body() body: PinLoginRequestDto,
    @Req() req: Request,
  ): Promise<TokenAuthResponse> {
    const issued = await this.pinLoginUseCase.execute(body, clientOf(req));
    return {
      ...authResponse(issued),
      accessToken: issued.accessToken,
      refreshToken: issued.refreshToken,
    };
  }

  @Public()
  @Throttle(STRICT)
  @Post('refresh')
  @ApiBody({ type: RefreshRequestDto, required: false })
  @ZodResponse({ status: 200, type: RefreshResponseDto, description: 'Token pair rotated' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<RefreshResponse> {
    const parsed = RefreshRequestSchema.safeParse(req.body ?? {});
    const bodyToken = parsed.success ? parsed.data.refreshToken : undefined;
    const token = bodyToken ?? refreshCookieOf(req);
    if (!token) throw new AppError(ErrorCode.UNAUTHENTICATED, 'No refresh token');
    try {
      const issued = await this.refreshUseCase.execute(token);
      if (bodyToken) {
        return {
          ...authResponse(issued),
          accessToken: issued.accessToken,
          refreshToken: issued.refreshToken,
        };
      }
      this.cookies.setSession(res, issued);
      return authResponse(issued);
    } catch (error) {
      if (!bodyToken) this.cookies.clearSession(res);
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @ApiBody({ type: RefreshRequestDto, required: false })
  @ZodResponse({ status: 200, type: OkDto })
  async logout(
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Ok> {
    const parsed = RefreshRequestSchema.safeParse(req.body ?? {});
    const refreshToken =
      (parsed.success ? parsed.data.refreshToken : undefined) ?? refreshCookieOf(req);
    await this.logoutUseCase.execute({
      ...(refreshToken ? { refreshToken } : {}),
      ...(req.user ? { sessionId: req.user.sessionId } : {}),
    });
    this.cookies.clearSession(res);
    return OK;
  }

  @Public()
  @Get('csrf')
  @ZodResponse({ status: 200, type: CsrfResponseDto, description: 'Sets the sv_csrf cookie' })
  csrf(@Res({ passthrough: true }) res: Response): CsrfResponse {
    return { csrfToken: this.cookies.setCsrf(res) };
  }

  @Public()
  @Post('verify-email')
  @ZodResponse({ status: 200, type: OkDto })
  async verifyEmail(@Body() body: TokenRequestDto): Promise<Ok> {
    await this.verifyEmailUseCase.execute(body.token);
    return OK;
  }

  @Public()
  @Throttle(MAIL)
  @Post('resend-verification')
  @ZodResponse({ status: 200, type: OkDto })
  async resendVerification(@Body() body: EmailRequestDto): Promise<Ok> {
    await this.resendVerificationUseCase.execute(body.email);
    return OK;
  }

  @Public()
  @Throttle(MAIL)
  @Post('forgot-password')
  @ZodResponse({ status: 200, type: OkDto })
  async forgotPassword(@Body() body: EmailRequestDto): Promise<Ok> {
    await this.forgotPasswordUseCase.execute(body.email);
    return OK;
  }

  @Public()
  @Throttle(STRICT)
  @Post('reset-password')
  @ZodResponse({ status: 200, type: OkDto })
  async resetPassword(@Body() body: ResetPasswordRequestDto): Promise<Ok> {
    await this.resetPasswordUseCase.execute(body);
    return OK;
  }

  @Throttle(STRICT)
  @Post('change-password')
  @ZodResponse({ status: 200, type: OkDto })
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() body: ChangePasswordRequestDto,
  ): Promise<Ok> {
    await this.changePasswordUseCase.execute({ userId: user.id, sessionId: user.sessionId }, body);
    return OK;
  }

  @Get('me')
  @ZodResponse({ status: 200, type: UserDto })
  async me(@CurrentUser() user: AuthUser): Promise<User> {
    return toUserDto(await this.getMeUseCase.execute(user.id));
  }

  @Patch('me')
  @ZodResponse({ status: 200, type: UserDto })
  async updateMe(
    @CurrentUser() user: AuthUser,
    @Body() body: UpdateProfileRequestDto,
  ): Promise<User> {
    return toUserDto(await this.updateProfileUseCase.execute(user.id, body));
  }

  @Get('sessions')
  @ZodResponse({ status: 200, type: [SessionDto] })
  async sessions(@CurrentUser() user: AuthUser): Promise<Session[]> {
    const sessions = await this.listSessionsUseCase.execute(user.id);
    return sessions.map((s) => toSessionDto(s, user.sessionId));
  }

  @Delete('sessions/:id')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OkDto })
  async revokeSession(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<Ok> {
    await this.revokeSessionUseCase.execute(user.id, id);
    return OK;
  }
}
