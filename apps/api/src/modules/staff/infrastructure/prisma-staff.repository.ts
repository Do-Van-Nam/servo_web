import { Injectable } from '@nestjs/common';
import { Role, type StaffQuery } from '@servo/contracts';
import { TransactionHost } from '@/core/database/prisma.service';
import { type Prisma, type User as UserRow } from '@/generated/prisma/client';
import { type StaffMember, type StaffRole } from '../domain/staff';
import { type NewStaff, type StaffPatch, type StaffRepository } from '../domain/staff.repository';

const STAFF_ROLES: StaffRole[] = [Role.WAITER, Role.CHEF, Role.MANAGER, Role.ADMIN];

function toStaff(row: UserRow): StaffMember {
  if (row.role === Role.CUSTOMER) throw new Error(`User ${row.id} is not a staff member`);
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    shift: row.shift,
    pinHash: row.pinHash,
    locale: row.locale,
    createdAt: row.createdAt,
    deletedAt: row.deletedAt,
  };
}

@Injectable()
export class PrismaStaffRepository implements StaffRepository {
  constructor(private readonly db: TransactionHost) {}

  async list(query: StaffQuery): Promise<StaffMember[]> {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      role: query.role ?? { in: STAFF_ROLES },
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { email: { contains: query.q, mode: 'insensitive' } },
              { phone: { contains: query.q } },
            ],
          }
        : {}),
    };
    const rows = await this.db.client.user.findMany({
      where,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toStaff);
  }

  async findById(
    id: string,
    options: { includeDeleted?: boolean } = {},
  ): Promise<StaffMember | null> {
    const row = await this.db.client.user.findFirst({
      where: {
        id,
        role: { in: STAFF_ROLES },
        ...(options.includeDeleted ? {} : { deletedAt: null }),
      },
    });
    return row ? toStaff(row) : null;
  }

  async emailInUse(email: string, exceptId?: string): Promise<boolean> {
    const row = await this.db.client.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true },
    });
    return row !== null && row.id !== exceptId;
  }

  async pinHashesOfRole(role: StaffRole, exceptId?: string): Promise<string[]> {
    const rows = await this.db.client.user.findMany({
      where: {
        role,
        deletedAt: null,
        pinHash: { not: null },
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
      select: { pinHash: true },
    });
    return rows.flatMap((r) => (r.pinHash ? [r.pinHash] : []));
  }

  async create(staff: NewStaff): Promise<StaffMember> {
    return toStaff(
      await this.db.client.user.create({ data: { ...staff, email: staff.email.toLowerCase() } }),
    );
  }

  async update(id: string, patch: StaffPatch): Promise<StaffMember> {
    return toStaff(
      await this.db.client.user.update({
        where: { id },
        data: { ...patch, ...(patch.email ? { email: patch.email.toLowerCase() } : {}) },
      }),
    );
  }

  async softDelete(id: string, at: Date): Promise<void> {
    await this.db.client.user.update({ where: { id }, data: { deletedAt: at } });
  }

  async restore(id: string): Promise<StaffMember> {
    return toStaff(await this.db.client.user.update({ where: { id }, data: { deletedAt: null } }));
  }

  async revokeSessions(userId: string, at: Date): Promise<void> {
    await this.db.client.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: at },
    });
  }

  async createInviteToken(token: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.db.client.verificationToken.create({ data: { ...token, purpose: 'STAFF_INVITE' } });
  }
}
