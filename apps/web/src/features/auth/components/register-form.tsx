'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { applyProblemFieldErrors, useErrorMessage } from '@/core/errors';
import { Link } from '@/i18n/navigation';
import { authApi, authKeys } from '../api/auth-api';
import { usePostLoginRedirect } from '../hooks/use-post-login-redirect';
import { type RegisterFormValues, registerFormSchema } from '../schemas/auth-forms';
import { AuthCard, FormBanner } from './auth-card';

export function RegisterForm() {
  const t = useTranslations('auth.register');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const redirect = usePostLoginRedirect();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', locale },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const parsed = registerFormSchema.parse(values);
    try {
      const { user } = await authApi.register({
        ...parsed,
        phone: parsed.phone ? parsed.phone : undefined,
      });
      queryClient.setQueryData(authKeys.me, user);
      toast.success(t('success'));
      redirect(user.role);
    } catch (error) {
      if (!applyProblemFieldErrors(error, form.setError, ['name', 'email', 'phone', 'password'])) {
        setFormError(errorMessage(error));
      }
    }
  });

  return (
    <AuthCard
      title={t('title')}
      subtitle={t('subtitle')}
      footer={
        <>
          {t('hasAccount')}{' '}
          <Link
            href="/login"
            className="font-bold text-accent-text hover:text-primary hover:underline"
          >
            {t('login')}
          </Link>
        </>
      }
    >
      {formError ? <FormBanner tone="error">{formError}</FormBanner> : null}
      <Form {...form}>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('name')}</FormLabel>
                <FormControl>
                  <Input autoComplete="name" placeholder={t('namePlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-3 grid-fit-50">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('email')}</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('phone')}</FormLabel>
                  <FormControl>
                    <Input
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder={t('phonePlaceholder')}
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('password')}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} />
                </FormControl>
                <FormDescription>{t('passwordHint')}</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" size="block" loading={form.formState.isSubmitting} className="mt-2">
            {form.formState.isSubmitting ? t('submitting') : t('submit')}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
