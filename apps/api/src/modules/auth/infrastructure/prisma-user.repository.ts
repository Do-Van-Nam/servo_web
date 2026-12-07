import { Injectable } from '@nestjs/common';
import { type Role } from '@servo/contracts';
import { TransactionHost } from '@/core/database/prisma.service';
import { type NewUser, type UserProfilePatch, type UserRepository } from '../domain/repositories';
import { type UserAccount } from '../domain/user';
import { toUserAccount } from './user.mapper';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: TransactionHost) {}

  async findById(id: string): Promise<UserAccount | null> {
    const row = await this.db.client.user.findUnique({ where: { id } });
    return row ? toUserAccount(row) : null;
  }

  async findByEmail(email: string): Promise<UserAccount | null> {
    const row = await this.db.client.user.findUnique({ where: { email: email.toLowerCase() } });
    return row ? toUserAccount(row) : null;
  }

  async findWithPinByRole(role: Role): Promise<UserAccount[]> {
    const rows = await this.db.client.user.findMany({
      where: { role, deletedAt: null, pinHash: { not: null } },
    });
    return rows.map(toUserAccount);
  }

  async create(user: NewUser): Promise<UserAccount> {
    return toUserAccount(await this.db.client.user.create({ data: user }));
  }

  async update(id: string, patch: UserProfilePatch): Promise<UserAccount> {
    return toUserAccount(await this.db.client.user.update({ where: { id }, data: patch }));
  }
}
