import { Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { AppConfig } from '@/core/config/app-config';
import { type MailMessage } from './mail.types';
import { renderMail } from './render-mail';

/** Renders and delivers one mail over SMTP (Mailpit in development). */
@Injectable()
export class MailTransport implements OnApplicationShutdown {
  private readonly logger = new Logger(MailTransport.name);
  private readonly transporter: Transporter;

  constructor(private readonly config: AppConfig) {
    const { env } = config;
    this.transporter = createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD ?? '' } } : {}),
    });
  }

  async deliver(message: MailMessage): Promise<void> {
    const rendered = await renderMail(message);
    await this.transporter.sendMail({
      from: this.config.env.MAIL_FROM,
      to: message.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
    this.logger.log(`mail "${message.template}" delivered`);
  }

  onApplicationShutdown(): void {
    this.transporter.close();
  }
}
