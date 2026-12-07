import { type Locale, type Role, type Shift } from '@servo/contracts';

/** Account as seen by the auth domain (no framework / ORM types). */
export interface UserAccount {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  passwordHash: string | null;
  pinHash: string | null;
  role: Role;
  shift: Shift | null;
  locale: Locale;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  deletedAt: Date | null;
}

export const isActive = (user: Pick<UserAccount, 'deletedAt'>): boolean => user.deletedAt === null;
