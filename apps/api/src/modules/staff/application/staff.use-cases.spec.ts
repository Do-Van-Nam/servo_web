import { ErrorCode, type StaffQuery } from '@servo/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock, FakeHasher, FakeUnitOfWork } from '../../../../test/unit/fakes';
import { type StaffMember, type StaffRole } from '../domain/staff';
import { type NewStaff, type StaffPatch, type StaffRepository } from '../domain/staff.repository';
import { PinPolicy } from './pin-policy';
import { type StaffMailer } from './ports';
import {
  CreateStaffUseCase,
  DeleteStaffUseCase,
  RestoreStaffUseCase,
  UpdateStaffUseCase,
} from './staff.use-cases';

class InMemoryStaff implements StaffRepository {
  readonly rows = new Map<string, StaffMember>();
  readonly revoked: string[] = [];
  readonly invites: string[] = [];

  list(_query: StaffQuery): Promise<StaffMember[]> {
    return Promise.resolve([...this.rows.values()].filter((r) => !r.deletedAt));
  }
  findById(id: string, options: { includeDeleted?: boolean } = {}): Promise<StaffMember | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row && (options.includeDeleted || !row.deletedAt) ? row : null);
  }
  emailInUse(email: string, exceptId?: string): Promise<boolean> {
    return Promise.resolve(
      [...this.rows.values()].some((r) => r.email === email && r.id !== exceptId),
    );
  }
  pinHashesOfRole(role: StaffRole, exceptId?: string): Promise<string[]> {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((r) => r.role === role && !r.deletedAt && r.id !== exceptId && r.pinHash)
        .map((r) => r.pinHash ?? ''),
    );
  }
  create(staff: NewStaff): Promise<StaffMember> {
    const row: StaffMember = { ...staff, locale: 'vi', createdAt: new Date(), deletedAt: null };
    this.rows.set(row.id, row);
    return Promise.resolve(row);
  }
  update(id: string, patch: StaffPatch): Promise<StaffMember> {
    const row = { ...(this.rows.get(id) as StaffMember), ...patch };
    this.rows.set(id, row);
    return Promise.resolve(row);
  }
  softDelete(id: string, at: Date): Promise<void> {
    const row = this.rows.get(id);
    if (row) row.deletedAt = at;
    return Promise.resolve();
  }
  restore(id: string): Promise<StaffMember> {
    return this.update(id, {}).then((row) => {
      row.deletedAt = null;
      return row;
    });
  }
  revokeSessions(userId: string): Promise<void> {
    this.revoked.push(userId);
    return Promise.resolve();
  }
  createInviteToken(token: { userId: string }): Promise<void> {
    this.invites.push(token.userId);
    return Promise.resolve();
  }
}

const mailer: StaffMailer & { sent: string[] } = {
  sent: [],
  sendInvite(staff) {
    this.sent.push(staff.email);
    return Promise.resolve();
  },
};

const manager = { id: 'manager-1', role: 'MANAGER' as const };
const admin = { id: 'admin-1', role: 'ADMIN' as const };
const base = { name: 'Nguyễn Thị Linh', phone: '0903118274', shift: 'MORNING' as const };

describe('staff use cases', () => {
  let repo: InMemoryStaff;
  let create: CreateStaffUseCase;
  const hasher = new FakeHasher();
  const clock = new FakeClock();

  beforeEach(() => {
    repo = new InMemoryStaff();
    mailer.sent.length = 0;
    create = new CreateStaffUseCase(
      repo,
      hasher,
      new FakeUnitOfWork(),
      mailer,
      clock,
      new PinPolicy(repo, hasher),
    );
  });

  it('creates a waiter, stores an invite token and emails it', async () => {
    const staff = await create.execute(manager, {
      ...base,
      email: 'linh@servo.local',
      role: 'WAITER',
      pin: '1111',
    });
    expect(staff.pinHash).toBe('hashed:1111');
    expect(repo.invites).toEqual([staff.id]);
    expect(mailer.sent).toEqual(['linh@servo.local']);
  });

  it('enforces PIN uniqueness within a role but allows it across roles', async () => {
    await create.execute(manager, { ...base, email: 'a@servo.local', role: 'WAITER', pin: '1111' });
    await expect(
      create.execute(manager, { ...base, email: 'b@servo.local', role: 'WAITER', pin: '1111' }),
    ).rejects.toMatchObject({ code: ErrorCode.STAFF_PIN_TAKEN });
    await expect(
      create.execute(manager, { ...base, email: 'c@servo.local', role: 'CHEF', pin: '1111' }),
    ).resolves.toBeDefined();
  });

  it('rejects a role change that would clash with an existing PIN', async () => {
    await create.execute(manager, { ...base, email: 'a@servo.local', role: 'WAITER', pin: '1111' });
    const chef = await create.execute(manager, {
      ...base,
      email: 'c@servo.local',
      role: 'CHEF',
      pin: '1111',
    });
    const update = new UpdateStaffUseCase(repo, hasher, clock, new PinPolicy(repo, hasher));
    await expect(update.execute(manager, chef.id, { role: 'WAITER' })).rejects.toMatchObject({
      code: ErrorCode.STAFF_PIN_TAKEN,
    });
  });

  it('only admins manage managers', async () => {
    await expect(
      create.execute(manager, { ...base, email: 'm@servo.local', role: 'MANAGER' }),
    ).rejects.toMatchObject({ code: ErrorCode.FORBIDDEN });
    await expect(
      create.execute(admin, { ...base, email: 'm@servo.local', role: 'MANAGER' }),
    ).resolves.toBeDefined();
  });

  it('cannot delete yourself; delete revokes sessions and restore undoes it', async () => {
    const staff = await create.execute(manager, {
      ...base,
      email: 'a@servo.local',
      role: 'WAITER',
    });
    const del = new DeleteStaffUseCase(repo, new FakeUnitOfWork(), clock);
    await expect(del.execute({ id: staff.id, role: 'MANAGER' }, staff.id)).rejects.toMatchObject({
      code: ErrorCode.CANNOT_DELETE_SELF,
    });
    await del.execute(manager, staff.id);
    expect(repo.revoked).toContain(staff.id);
    const restored = await new RestoreStaffUseCase(repo, new PinPolicy(repo, hasher)).execute(
      manager,
      staff.id,
    );
    expect(restored.deletedAt).toBeNull();
  });
});
