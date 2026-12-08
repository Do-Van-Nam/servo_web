import { KITCHEN_ROLES } from '@servo/contracts';
import type { Metadata } from 'next';
import { AdminShell } from '@/components/layout/admin-shell';
import { currentPath } from '@/core/auth/current-path';
import { requireUser } from '@/core/auth/session';
import { UserMenu } from '@/features/auth';
import { NotificationBell } from '@/features/notifications';

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Staff area (`/admin/**`). The kitchen is open to CHEF+; management pages add their own
 * MANAGER/ADMIN guard in `(management)/layout.tsx`.
 */
export default async function AdminLayout({ children }: LayoutProps<'/[locale]'>) {
  const user = await requireUser(await currentPath('/admin'), KITCHEN_ROLES);
  return (
    <AdminShell
      role={user.role}
      userSlot={<UserMenu user={user} variant="card" />}
      compactUserSlot={<UserMenu user={user} />}
      actions={<NotificationBell />}
    >
      {children}
    </AdminShell>
  );
}
