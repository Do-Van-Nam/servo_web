import { ErrorCode, Role, type Shift } from '@servo/contracts';
import { DomainError } from '@/core/errors/app-error';

export type StaffRole = Exclude<Role, 'CUSTOMER'>;

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: StaffRole;
  shift: Shift | null;
  pinHash: string | null;
  locale: string;
  createdAt: Date;
  deletedAt: Date | null;
}

const PRIVILEGED: readonly Role[] = [Role.MANAGER, Role.ADMIN];

/** ADMIN manages everyone; MANAGER manages only waiters and chefs. */
export function canManage(actorRole: Role, targetRole: Role): boolean {
  if (actorRole === Role.ADMIN) return true;
  return actorRole === Role.MANAGER && !PRIVILEGED.includes(targetRole);
}

export function assertCanManage(actorRole: Role, ...targetRoles: Role[]): void {
  if (targetRoles.some((role) => !canManage(actorRole, role))) {
    throw new DomainError(
      ErrorCode.FORBIDDEN,
      'Only an admin can manage manager or admin accounts',
    );
  }
}

export const staffNotFound = () => new DomainError(ErrorCode.NOT_FOUND, 'Staff member not found');
export const pinTaken = () =>
  new DomainError(ErrorCode.STAFF_PIN_TAKEN, 'Another staff member of this role uses this PIN');
export const cannotDeleteSelf = () =>
  new DomainError(ErrorCode.CANNOT_DELETE_SELF, 'You cannot delete your own account');
export const emailTaken = () => new DomainError(ErrorCode.EMAIL_TAKEN, 'Email already registered');

export const STAFF_INVITE_TTL_MS = 7 * 24 * 3_600_000;
