import {
  AuthResponseSchema,
  ChangePasswordRequestSchema,
  CsrfResponseSchema,
  EmailRequestSchema,
  LoginRequestSchema,
  OkSchema,
  PinLoginRequestSchema,
  RefreshRequestSchema,
  RefreshResponseSchema,
  RegisterRequestSchema,
  ResetPasswordRequestSchema,
  SessionSchema,
  TokenAuthResponseSchema,
  TokenRequestSchema,
  UpdateProfileRequestSchema,
  UserSchema,
} from '@servo/contracts';
import { createZodDto } from 'nestjs-zod';

export class RegisterRequestDto extends createZodDto(RegisterRequestSchema) {}
export class LoginRequestDto extends createZodDto(LoginRequestSchema) {}
export class PinLoginRequestDto extends createZodDto(PinLoginRequestSchema) {}
export class RefreshRequestDto extends createZodDto(RefreshRequestSchema) {}
export class TokenRequestDto extends createZodDto(TokenRequestSchema) {}
export class EmailRequestDto extends createZodDto(EmailRequestSchema) {}
export class ResetPasswordRequestDto extends createZodDto(ResetPasswordRequestSchema) {}
export class ChangePasswordRequestDto extends createZodDto(ChangePasswordRequestSchema) {}
export class UpdateProfileRequestDto extends createZodDto(UpdateProfileRequestSchema) {}

export class UserDto extends createZodDto(UserSchema) {}
export class AuthResponseDto extends createZodDto(AuthResponseSchema) {}
export class TokenAuthResponseDto extends createZodDto(TokenAuthResponseSchema) {}
export class RefreshResponseDto extends createZodDto(RefreshResponseSchema) {}
export class SessionDto extends createZodDto(SessionSchema) {}
export class CsrfResponseDto extends createZodDto(CsrfResponseSchema) {}
export class OkDto extends createZodDto(OkSchema) {}
