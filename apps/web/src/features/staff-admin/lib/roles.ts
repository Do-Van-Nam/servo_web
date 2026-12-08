import type { Role } from '@servo/contracts';

export type StaffRole = Exclude<Role, 'CUSTOMER'>;

const ASSIGNABLE: Record<'MANAGER' | 'ADMIN', readonly StaffRole[]> = {
  ADMIN: ['WAITER', 'CHEF', 'MANAGER', 'ADMIN'],
  MANAGER: ['WAITER', 'CHEF'],
};

/** Roles the viewer may assign (a MANAGER can't create or promote MANAGER / ADMIN). */
export function assignableRoles(viewer: Role): readonly StaffRole[] {
  return viewer === 'ADMIN' || viewer === 'MANAGER' ? ASSIGNABLE[viewer] : [];
}

/** Whether the viewer may edit / delete a member with `target` role (never themself). */
export function canManage(viewer: { id: string; role: Role }, target: { id: string; role: Role }) {
  return (
    viewer.id !== target.id &&
    (assignableRoles(viewer.role) as readonly Role[]).includes(target.role)
  );
}

export const SHIFTS = ['MORNING', 'AFTERNOON', 'EVENING', 'FULL_TIME'] as const;
