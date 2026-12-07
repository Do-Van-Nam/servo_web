import { Locale } from '@servo/contracts';
import { type User as UserRow } from '@/generated/prisma/client';
import { type UserAccount } from '../domain/user';

export const toLocale = (value: string): Locale => (value === Locale.EN ? Locale.EN : Locale.VI);

export function toUserAccount(row: UserRow): UserAccount {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    passwordHash: row.passwordHash,
    pinHash: row.pinHash,
    role: row.role,
    shift: row.shift,
    locale: toLocale(row.locale),
    emailVerifiedAt: row.emailVerifiedAt,
    createdAt: row.createdAt,
    deletedAt: row.deletedAt,
  };
}
