import { Injectable } from '@nestjs/common';
import { AppConfig } from '@/core/config/app-config';
import { MailService } from '@/core/mail/mail.service';
import { type AuthMailer } from '../application/ports';
import { type UserAccount } from '../domain/user';

/** Links point to the web app (locale-prefixed for English, D40). */
export function webLink(webUrl: string, locale: string, path: string): string {
  const base = webUrl.replace(/\/+$/, '');
  return `${base}${locale === 'en' ? '/en' : ''}${path}`;
}

@Injectable()
export class MailAuthMailer implements AuthMailer {
  constructor(
    private readonly mail: MailService,
    private readonly config: AppConfig,
  ) {}

  sendEmailVerification(user: UserAccount, token: string): Promise<void> {
    return this.mail.send({
      template: 'verify-email',
      to: user.email,
      locale: user.locale,
      props: {
        name: user.name,
        url: webLink(this.config.env.WEB_PUBLIC_URL, user.locale, `/verify-email?token=${token}`),
      },
    });
  }

  sendPasswordReset(user: UserAccount, token: string): Promise<void> {
    return this.mail.send({
      template: 'reset-password',
      to: user.email,
      locale: user.locale,
      props: {
        name: user.name,
        url: webLink(this.config.env.WEB_PUBLIC_URL, user.locale, `/reset-password?token=${token}`),
      },
    });
  }
}
