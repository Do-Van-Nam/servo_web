import { MANAGEMENT_ROLES } from '@servo/contracts';
import { currentPath } from '@/core/auth/current-path';
import { requireUser } from '@/core/auth/session';

/** Dashboard, reports, menu, staff, tables: MANAGER / ADMIN only. */
export default async function ManagementLayout({ children }: LayoutProps<'/[locale]'>) {
  await requireUser(await currentPath('/admin'), MANAGEMENT_ROLES);
  return children;
}
