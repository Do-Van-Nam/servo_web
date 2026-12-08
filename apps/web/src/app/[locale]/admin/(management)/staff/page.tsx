import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getSession } from '@/core/auth/session';
import { StaffAdmin } from '@/features/staff-admin';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.titles');
  return { title: t('staff') };
}

export default async function AdminStaffPage() {
  // (management)/layout.tsx already enforced MANAGER/ADMIN.
  const user = await getSession();
  if (!user) return null;
  return <StaffAdmin viewer={{ id: user.id, role: user.role }} />;
}
