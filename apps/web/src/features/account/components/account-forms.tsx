'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { Locale } from '@servo/contracts';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChoiceChips } from '@/components/ui/choice-chips';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { applyProblemFieldErrors, useErrorMessage } from '@/core/errors';
import { useChangePassword, useUpdateProfile } from '../api/account-api';
import {
  type PasswordFormValues,
  passwordFormSchema,
  type ProfileFormInput,
  type ProfileFormOutput,
  profileFormSchema,
} from '../schemas/account-forms';

export interface AccountUser {
  name: string;
  email: string;
  phone: string | null;
  locale: Locale;
  emailVerified: boolean;
}

const LANGUAGES: { value: Locale; label: string }[] = [
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'en', label: 'English' },
];

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="m-0 text-title font-extrabold tracking-tight">{children}</h2>;
}

export function ProfileForm({ user }: { user: AccountUser }) {
  const t = useTranslations('account.profile');
  const errorMessage = useErrorMessage();
  const update = useUpdateProfile();
  const form = useForm<ProfileFormInput, unknown, ProfileFormOutput>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { name: user.name, phone: user.phone ?? '', locale: user.locale },
  });

  const onSubmit = async (values: ProfileFormOutput) => {
    try {
      await update.mutateAsync({ data: values });
      form.reset({ name: values.name, phone: values.phone ?? '', locale: values.locale });
      toast.success(t('saved'));
    } catch (error) {
      if (!applyProblemFieldErrors(error, form.setError, ['name', 'phone', 'locale'])) {
        toast.error(errorMessage(error));
      }
    }
  };

  return (
    <Card padding="lg" className="flex flex-col gap-5">
      <SectionTitle>{t('title')}</SectionTitle>
      <Form {...form}>
        <form
          noValidate
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
          className="flex flex-col gap-4.5"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('name')}</FormLabel>
                <FormControl>
                  <Input autoComplete="name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex flex-col gap-2">
            <span className="text-label font-bold tracking-wide text-secondary uppercase">
              {t('email')}
            </span>
            <span className="flex flex-wrap items-center gap-2 text-body-sm">
              {user.email}
              {user.emailVerified ? null : (
                <Badge tone="warning" size="xs">
                  {t('emailUnverified')}
                </Badge>
              )}
            </span>
          </div>
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('phone')}</FormLabel>
                <FormControl>
                  <Input type="tel" inputMode="tel" autoComplete="tel" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="locale"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('language')}</FormLabel>
                <ChoiceChips<Locale>
                  size="md"
                  label={t('language')}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={LANGUAGES}
                />
              </FormItem>
            )}
          />
          <div>
            <Button type="submit" loading={update.isPending} disabled={!form.formState.isDirty}>
              {t('save')}
            </Button>
          </div>
        </form>
      </Form>
    </Card>
  );
}

export function ChangePasswordForm() {
  const t = useTranslations('account.password');
  const errorMessage = useErrorMessage();
  const change = useChangePassword();
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const onSubmit = async (values: PasswordFormValues) => {
    try {
      await change.mutateAsync({ data: values });
      form.reset();
      toast.success(t('changed'));
    } catch (error) {
      if (!applyProblemFieldErrors(error, form.setError, ['currentPassword', 'newPassword'])) {
        toast.error(errorMessage(error));
      }
    }
  };

  return (
    <Card padding="lg" className="flex flex-col gap-5">
      <SectionTitle>{t('title')}</SectionTitle>
      <Form {...form}>
        <form
          noValidate
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
          className="flex flex-col gap-4.5"
        >
          <FormField
            control={form.control}
            name="currentPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('current')}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="current-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="newPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('new')}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div>
            <Button type="submit" variant="secondary" loading={change.isPending}>
              {t('submit')}
            </Button>
          </div>
        </form>
      </Form>
    </Card>
  );
}
