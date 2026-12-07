import { currentPath } from '@/core/auth/current-path';
import { requireUser } from '@/core/auth/session';

/** Pages for any signed-in user (`/account`, `/notifications`). */
export default async function MemberLayout({ children }: LayoutProps<'/[locale]'>) {
  await requireUser(await currentPath('/account'));
  return children;
}
