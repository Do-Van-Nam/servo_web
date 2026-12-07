'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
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
import { authApi } from '../api/auth-api';
import { type ResetFormValues, resetFormSchema } from '../schemas/auth-forms';
import { AuthCard, FormBanner } from './auth-card';

/** Password reset and staff invitation (`?invite=1`) share the same token flow. */
export function ResetPasswordForm() {
  const t = useTranslations('auth.reset');
  const tLogin = useTranslations('auth.login');
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const invite = params.get('invite') === '1';
  const errorMessage = useErrorMessage();
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ResetFormValues>({
    resolver: zodResolver(resetFormSchema),
    defaultValues: { password: '', confirm: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.resetPassword({ token, password: values.password });
      setDone(true);
    } catch (error) {
      if (!applyProblemFieldErrors(error, form.setError, ['password'])) {
        setFormError(errorMessage(error));
      }
    }
  });

  const title = invite ? t('inviteTitle') : t('title');
  const subtitle = invite ? t('inviteSubtitle') : t('subtitle');

  if (token.length < 16) {
    return (
      <AuthCard title={title}>
        <FormBanner tone="error">{t('missingToken')}</FormBanner>
        <Button asChild variant="secondary" size="block">
          <Link href="/forgot-password">{t('requestNew')}</Link>
        </Button>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title={title}>
        <FormBanner tone="success">{t('success')}</FormBanner>
        <Button asChild size="block">
          <Link href="/login">{tLogin('submit')}</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={title} subtitle={subtitle}>
      {formError ? <FormBanner tone="error">{formError}</FormBanner> : null}
      <Form {...form}>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('password')}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirm"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('confirm')}</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" size="block" loading={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? t('submitting') : t('submit')}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
