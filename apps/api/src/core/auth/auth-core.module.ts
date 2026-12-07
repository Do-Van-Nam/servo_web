import { Global, Module } from '@nestjs/common';
import { AccessTokenService } from './access-token.service';
import { AuthGuard } from './auth.guard';
import { RolesGuard } from './roles.guard';

@Global()
@Module({
  providers: [AccessTokenService, AuthGuard, RolesGuard],
  exports: [AccessTokenService, AuthGuard, RolesGuard],
})
export class AuthCoreModule {}
