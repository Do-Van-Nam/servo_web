import { type Shift, type StaffQuery } from '@servo/contracts';
import { type StaffMember, type StaffRole } from './staff';

export interface NewStaff {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: StaffRole;
  shift: Shift;
  pinHash: string | null;
}

export interface StaffPatch {
  name?: string;
  email?: string;
  phone?: string;
  role?: StaffRole;
  shift?: Shift;
  pinHash?: string;
}

export interface StaffRepository {
  list(query: StaffQuery): Promise<StaffMember[]>;
  findById(id: string, options?: { includeDeleted?: boolean }): Promise<StaffMember | null>;
  /** Any account (customer or staff, deleted or not) using the email. */
  emailInUse(email: string, exceptId?: string): Promise<boolean>;
  /** PIN hashes of active staff with this role (excluding one id). */
  pinHashesOfRole(role: StaffRole, exceptId?: string): Promise<string[]>;
  create(staff: NewStaff): Promise<StaffMember>;
  update(id: string, patch: StaffPatch): Promise<StaffMember>;
  softDelete(id: string, at: Date): Promise<void>;
  restore(id: string): Promise<StaffMember>;
  revokeSessions(userId: string, at: Date): Promise<void>;
  createInviteToken(token: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
}

export const STAFF_REPOSITORY = Symbol('StaffRepository');
