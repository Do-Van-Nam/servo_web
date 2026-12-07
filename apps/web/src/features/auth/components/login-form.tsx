'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { refreshSession } from '@servo/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { applyProblemFieldErrors, useErrorMessage } from '@/core/errors';
import { Link } from '@/i18n/navigation';
import { authApi, authKeys, fetchCurrentUser } from '../api/auth-api';
import { usePostLoginRedirect } from '../hooks/use-post-login-redirect';
import { type LoginFormValues, loginFormSchema } from '../schemas/auth-forms';
import { AuthCard, FormBanner } from './auth-card';

export function LoginForm() {
  const t = useTranslations('auth.login');
  const errorMessage = useErrorMessage();
  const params = useSearchParams();
  const redirect = usePostLoginRedirect();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  // D27: the refresh cookie is scoped to the API path, so the proxy cannot see it.
  // A visitor with an expired access token lands here: try one silent refresh first.
  useEffect(() => {
    let cancelled = false;
    const isCancelled = () => cancelled;
    void (async () => {
      if (!(await refreshSession()) || isCancelled()) return;
      const user = await fetchCurrentUser().catch(() => null);
      if (user && !isCancelled()) {
        queryClient.setQueryData(authKeys.me, user);
        redirect(user.role);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [queryClient, redirect]);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const { user } = await authApi.login(loginFormSchema.parse(values));
      queryClient.setQueryData(authKeys.me, user);
      redirect(user.role);
    } catch (error) {
      if (!applyProblemFieldErrors(error, form.setError, ['email', 'password'])) {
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
          {t('noAccount')}{' '}
          <Link
            href="/register"
            className="font-bold text-accent-text hover:text-primary hover:underline"
          >
            {t('register')}
          </Link>
        </>
      }
    >
      {params.get('expired') ? <FormBanner tone="error">{t('sessionExpired')}</FormBanner> : null}
      {formError ? <FormBanner tone="error">{formError}</FormBanner> : null}
      <Form {...form}>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder={t('emailPlaceholder')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between gap-3">
                  <FormLabel>{t('password')}</FormLabel>
                  <Link
                    href="/forgot-password"
                    className="text-label font-semibold text-accent-text hover:text-primary hover:underline"
                  >
                    {t('forgot')}
                  </Link>
                </div>
                <FormControl>
                  <Input type="password" autoComplete="current-password" {...field} />
                </FormControl>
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
