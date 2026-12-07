import { Inject, Injectable } from '@nestjs/common';
import { PASSWORD_HASHER, type PasswordHasher } from '@/core/crypto/password-hasher';
import { pinTaken, type StaffRole } from '../domain/staff';
import { STAFF_REPOSITORY, type StaffRepository } from '../domain/staff.repository';

/**
 * PINs are argon2-hashed, so uniqueness per role means verifying the candidate against every
 * hash of that role (a handful per restaurant). Same PIN across roles is allowed (the app
 * asks for the role first).
 */
@Injectable()
export class PinPolicy {
  constructor(
    @Inject(STAFF_REPOSITORY) private readonly staff: StaffRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
  ) {}

  async assertAvailable(role: StaffRole, pin: string, exceptId?: string): Promise<void> {
    const hashes = await this.staff.pinHashesOfRole(role, exceptId);
    for (const hash of hashes) {
      if (await this.hasher.verify(hash, pin)) throw pinTaken();
    }
  }

  /** Re-checks an existing hash (role change / restore) without knowing the PIN. */
  async assertHashAvailable(role: StaffRole, pinHash: string, exceptId: string): Promise<void> {
    const hashes = await this.staff.pinHashesOfRole(role, exceptId);
    if (hashes.includes(pinHash)) throw pinTaken();
  }
}
