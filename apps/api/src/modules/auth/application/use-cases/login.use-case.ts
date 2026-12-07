import { Inject, Injectable } from '@nestjs/common';
import { type LoginRequest, type PinLoginRequest } from '@servo/contracts';
import { randomToken } from '@/core/crypto/tokens';
import { PASSWORD_HASHER, type PasswordHasher } from '@/core/crypto/password-hasher';
import { invalidCredentials } from '../../domain/auth.errors';
import { USER_REPOSITORY, type UserRepository } from '../../domain/repositories';
import { isActive } from '../../domain/user';
import { type ClientInfo, type IssuedSession } from '../ports';
import { SessionIssuer } from '../session-issuer';

@Injectable()
export class LoginUseCase {
  /** Hash of a random secret, verified against when the email is unknown. */
  private dummyHash: Promise<string> | undefined;

  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    private readonly issuer: SessionIssuer,
  ) {}

  async execute(input: LoginRequest, client: ClientInfo): Promise<IssuedSession> {
    const user = await this.users.findByEmail(input.email);
    const hash = user && isActive(user) ? user.passwordHash : null;
    // Always run one argon2 verification so response time does not reveal unknown emails.
    this.dummyHash ??= this.hasher.hash(randomToken(16));
    const ok = await this.hasher.verify(hash ?? (await this.dummyHash), input.password);
    if (!user || !hash || !ok) throw invalidCredentials();
    return this.issuer.start(user, client);
  }
}

/** Staff mobile app: role + 4-digit PIN (D22, D24). */
@Injectable()
export class PinLoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    private readonly issuer: SessionIssuer,
  ) {}

  async execute(input: PinLoginRequest, client: ClientInfo): Promise<IssuedSession> {
    const candidates = await this.users.findWithPinByRole(input.role);
    for (const user of candidates) {
      if (user.pinHash && (await this.hasher.verify(user.pinHash, input.pin))) {
        return this.issuer.start(user, client);
      }
    }
    throw invalidCredentials();
  }
}
