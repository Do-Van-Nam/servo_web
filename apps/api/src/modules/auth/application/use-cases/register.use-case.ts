import { Inject, Injectable } from '@nestjs/common';
import { type RegisterRequest, Role } from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { PASSWORD_HASHER, type PasswordHasher } from '@/core/crypto/password-hasher';
import { UNIT_OF_WORK, type UnitOfWork } from '@/core/database/unit-of-work';
import { emailTaken } from '../../domain/auth.errors';
import { USER_REPOSITORY, type UserRepository } from '../../domain/repositories';
import { VerificationPurpose } from '../../domain/verification';
import { AUTH_MAILER, type AuthMailer, type ClientInfo, type IssuedSession } from '../ports';
import { SessionIssuer } from '../session-issuer';
import { VerificationLinks } from '../verification-links';

/** Customer self sign-up: creates the account, signs in, sends the verification email. */
@Injectable()
export class RegisterUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(AUTH_MAILER) private readonly mailer: AuthMailer,
    private readonly issuer: SessionIssuer,
    private readonly links: VerificationLinks,
  ) {}

  async execute(input: RegisterRequest, client: ClientInfo): Promise<IssuedSession> {
    if (await this.users.findByEmail(input.email)) throw emailTaken();
    const passwordHash = await this.hasher.hash(input.password);
    const { issued, token } = await this.uow.run(async () => {
      const user = await this.users.create({
        id: uuidv7(),
        email: input.email,
        name: input.name,
        phone: input.phone ?? null,
        passwordHash,
        role: Role.CUSTOMER,
        locale: input.locale,
      });
      const verifyToken = await this.links.issue(user.id, VerificationPurpose.EMAIL_VERIFY);
      return { issued: await this.issuer.start(user, client), token: verifyToken };
    });
    await this.mailer.sendEmailVerification(issued.user, token);
    return issued;
  }
}
