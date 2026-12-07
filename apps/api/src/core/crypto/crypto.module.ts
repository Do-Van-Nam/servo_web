import { Global, Module } from '@nestjs/common';
import { SystemClock, CLOCK } from '@/core/clock/clock';
import { Argon2PasswordHasher, PASSWORD_HASHER } from './password-hasher';

@Global()
@Module({
  providers: [
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [PASSWORD_HASHER, CLOCK],
})
export class CryptoModule {}
