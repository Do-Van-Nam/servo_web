'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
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
import { Spinner } from '@/components/ui/spinner';
import { useErrorMessage } from '@/core/errors';
import { Link } from '@/i18n/navigation';
import { authApi } from '../api/auth-api';
import { type ForgotFormValues, forgotFormSchema } from '../schemas/auth-forms';
import { AuthCard, FormBanner } from './auth-card';

/** Consumes `?token=` once on mount; offers to resend the email when it fails. */
export function VerifyEmail() {
  const t = useTranslations('auth.verify');
  const errorMessage = useErrorMessage();
  const token = useSearchParams().get('token') ?? '';
  const started = useRef(false);
  const [resent, setResent] = useState(false);
  const verify = useMutation({
    mutationFn: (value: string) => authApi.verifyEmail({ token: value }),
  });
  const { mutate } = verify;
  const form = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotFormSchema),
    defaultValues: { email: '' },
  });

  useEffect(() => {
    if (started.current || token.length < 16) return;
    started.current = true;
    mutate(token);
  }, [token, mutate]);

  const onResend = form.handleSubmit(async (values) => {
    try {
      await authApi.resendVerification(forgotFormSchema.parse(values));
      setResent(true);
    } catch (error) {
      form.setError('email', { type: 'server', message: errorMessage(error) });
    }
  });

  const failed = token.length < 16 || verify.isError;

  return (
    <AuthCard title={t('title')}>
      {verify.isPending ? (
        <div role="status" className="flex items-center gap-3 text-body text-secondary">
          <Spinner /> {t('verifying')}
        </div>
      ) : null}
      {verify.isSuccess ? (
        <>
          <FormBanner tone="success">{t('success')}</FormBanner>
          <Button asChild size="block">
            <Link href="/">{t('continue')}</Link>
          </Button>
        </>
      ) : null}
      {failed ? (
        <>
          <FormBanner tone="error">
            {verify.error ? errorMessage(verify.error) : t('failed')}
          </FormBanner>
          {resent ? (
            <FormBanner tone="success">{t('resent')}</FormBanner>
          ) : (
            <Form {...form}>
              <form noValidate onSubmit={onResend} className="flex flex-col gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('resendTitle')}</FormLabel>
                      <FormControl>
                        <Input type="email" autoComplete="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="block"
                  loading={form.formState.isSubmitting}
                >
                  {t('resend')}
                </Button>
              </form>
            </Form>
          )}
        </>
      ) : null}
    </AuthCard>
  );
}
