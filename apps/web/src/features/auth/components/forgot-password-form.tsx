'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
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
import { useErrorMessage } from '@/core/errors';
import { Link } from '@/i18n/navigation';
import { authApi } from '../api/auth-api';
import { type ForgotFormValues, forgotFormSchema } from '../schemas/auth-forms';
import { AuthCard, FormBanner } from './auth-card';

export function ForgotPasswordForm() {
  const t = useTranslations('auth.forgot');
  const errorMessage = useErrorMessage();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotFormSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.forgotPassword(forgotFormSchema.parse(values));
      setSent(true);
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <AuthCard
      title={t('title')}
      subtitle={t('subtitle')}
      footer={
        <Link
          href="/login"
          className="font-bold text-accent-text hover:text-primary hover:underline"
        >
          {t('backToLogin')}
        </Link>
      }
    >
      {sent ? <FormBanner tone="success">{t('sent')}</FormBanner> : null}
      {formError ? <FormBanner tone="error">{formError}</FormBanner> : null}
      {sent ? null : (
        <Form {...form}>
          <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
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
            <Button type="submit" size="block" loading={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? t('submitting') : t('submit')}
            </Button>
          </form>
        </Form>
      )}
    </AuthCard>
  );
}
