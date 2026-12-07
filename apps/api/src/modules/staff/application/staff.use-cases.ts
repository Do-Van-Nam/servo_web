import { Inject, Injectable } from '@nestjs/common';
import {
  type CreateStaffRequest,
  type Role,
  type StaffQuery,
  type UpdateStaffRequest,
} from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { PASSWORD_HASHER, type PasswordHasher } from '@/core/crypto/password-hasher';
import { randomToken, sha256 } from '@/core/crypto/tokens';
import { UNIT_OF_WORK, type UnitOfWork } from '@/core/database/unit-of-work';
import {
  assertCanManage,
  cannotDeleteSelf,
  emailTaken,
  STAFF_INVITE_TTL_MS,
  type StaffMember,
  staffNotFound,
} from '../domain/staff';
import {
  STAFF_REPOSITORY,
  type StaffPatch,
  type StaffRepository,
} from '../domain/staff.repository';
import { PinPolicy } from './pin-policy';
import { STAFF_MAILER, type StaffMailer } from './ports';

export interface Actor {
  id: string;
  role: Role;
}

@Injectable()
export class ListStaffUseCase {
  constructor(@Inject(STAFF_REPOSITORY) private readonly staff: StaffRepository) {}

  execute(query: StaffQuery): Promise<StaffMember[]> {
    return this.staff.list(query);
  }
}

/** Creates the account without a password and emails a set-password invitation. */
@Injectable()
export class CreateStaffUseCase {
  constructor(
    @Inject(STAFF_REPOSITORY) private readonly staff: StaffRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(STAFF_MAILER) private readonly mailer: StaffMailer,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly pins: PinPolicy,
  ) {}

  async execute(actor: Actor, input: CreateStaffRequest): Promise<StaffMember> {
    assertCanManage(actor.role, input.role);
    if (await this.staff.emailInUse(input.email)) throw emailTaken();
    if (input.pin) await this.pins.assertAvailable(input.role, input.pin);
    const pinHash = input.pin ? await this.hasher.hash(input.pin) : null;
    const token = randomToken(32);

    const member = await this.uow.run(async () => {
      const created = await this.staff.create({
        id: uuidv7(),
        name: input.name,
        email: input.email,
        phone: input.phone,
        role: input.role,
        shift: input.shift,
        pinHash,
      });
      await this.staff.createInviteToken({
        id: uuidv7(),
        userId: created.id,
        tokenHash: sha256(token),
        expiresAt: new Date(this.clock.now().getTime() + STAFF_INVITE_TTL_MS),
      });
      return created;
    });
    await this.mailer.sendInvite(member, token);
    return member;
  }
}

@Injectable()
export class UpdateStaffUseCase {
  constructor(
    @Inject(STAFF_REPOSITORY) private readonly staff: StaffRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly pins: PinPolicy,
  ) {}

  async execute(actor: Actor, id: string, input: UpdateStaffRequest): Promise<StaffMember> {
    const current = await this.staff.findById(id);
    if (!current) throw staffNotFound();
    const role = input.role ?? current.role;
    assertCanManage(actor.role, current.role, role);
    if (
      input.email &&
      input.email !== current.email &&
      (await this.staff.emailInUse(input.email, id))
    ) {
      throw emailTaken();
    }

    const patch: StaffPatch = {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.shift !== undefined ? { shift: input.shift } : {}),
      ...(input.role !== undefined ? { role: input.role } : {}),
    };
    if (input.pin) {
      await this.pins.assertAvailable(role, input.pin, id);
      patch.pinHash = await this.hasher.hash(input.pin);
    } else if (role !== current.role && current.pinHash) {
      await this.pins.assertHashAvailable(role, current.pinHash, id);
    }
    const updated = await this.staff.update(id, patch);
    // A role change must take effect immediately: force re-authentication.
    if (role !== current.role) await this.staff.revokeSessions(id, this.clock.now());
    return updated;
  }
}

@Injectable()
export class DeleteStaffUseCase {
  constructor(
    @Inject(STAFF_REPOSITORY) private readonly staff: StaffRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(actor: Actor, id: string): Promise<void> {
    if (actor.id === id) throw cannotDeleteSelf();
    const current = await this.staff.findById(id);
    if (!current) throw staffNotFound();
    assertCanManage(actor.role, current.role);
    const now = this.clock.now();
    await this.uow.run(async () => {
      await this.staff.softDelete(id, now);
      await this.staff.revokeSessions(id, now);
    });
  }
}

/** Undo of a delete (10 s toast in the UI, D16). */
@Injectable()
export class RestoreStaffUseCase {
  constructor(
    @Inject(STAFF_REPOSITORY) private readonly staff: StaffRepository,
    private readonly pins: PinPolicy,
  ) {}

  async execute(actor: Actor, id: string): Promise<StaffMember> {
    const current = await this.staff.findById(id, { includeDeleted: true });
    if (!current) throw staffNotFound();
    assertCanManage(actor.role, current.role);
    if (current.deletedAt === null) return current;
    if (current.pinHash) await this.pins.assertHashAvailable(current.role, current.pinHash, id);
    return this.staff.restore(id);
  }
}
