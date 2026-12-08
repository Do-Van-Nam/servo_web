import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { getSession } from '@/core/auth/session';
import { pageMetadata } from '@/core/seo/metadata';
import {
  ChangePasswordForm,
  NotificationPrefsMatrix,
  ProfileForm,
  SessionsList,
} from '@/features/account';

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('account'), getLocale()]);
  return pageMetadata({ locale: locale, path: '/account', title: t('metaTitle'), noIndex: true });
}

/** Profile, password, sessions and notification settings for any signed-in user. */
export default async function AccountPage() {
  // (member)/layout.tsx already required a session.
  const [t, user] = await Promise.all([getTranslations('account'), getSession()]);
  if (!user) return null;
  return (
    <div className="mx-auto flex max-w-track flex-col gap-6 px-5 pt-8 pb-16 wide:pt-12">
      <h1 className="m-0 text-h1 font-extrabold tracking-tight">{t('title')}</h1>
      <div className="grid gap-5 wide:grid-cols-2 wide:items-start">
        <ProfileForm
          user={{
            name: user.name,
            email: user.email,
            phone: user.phone,
            locale: user.locale,
            emailVerified: user.emailVerified,
          }}
        />
        <div className="flex flex-col gap-5">
          <ChangePasswordForm />
          <SessionsList />
        </div>
      </div>
      <NotificationPrefsMatrix />
    </div>
  );
}
