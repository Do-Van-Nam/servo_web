import { type INestApplication } from '@nestjs/common';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { AUTH_COOKIES, CSRF_HEADER } from '@servo/contracts';
import request, { type Response } from 'supertest';
import { inject } from 'vitest';
import { PrismaService } from '@/core/database/prisma.service';
import { MailTransport } from '@/core/mail/mail-transport';
import { type MailMessage } from '@/core/mail/mail.types';
import './context';

export const e2eInfra = inject('e2e');
/** Use as `describe.skipIf(skipE2e)(...)`; the global setup prints why. */
export const skipE2e = !e2eInfra.available;

/** Captures mails instead of talking SMTP (links are asserted from here). */
export class CapturingMailTransport {
  readonly sent: MailMessage[] = [];

  deliver(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }

  onApplicationShutdown(): void {
    // nothing to close
  }

  last(template: MailMessage['template'], to?: string): MailMessage | undefined {
    return [...this.sent].reverse().find((m) => m.template === template && (!to || m.to === to));
  }

  /** Mails go through the BullMQ `mail` queue, so delivery is asynchronous: poll for it. */
  async waitFor(
    template: MailMessage['template'],
    to?: string,
    timeoutMs = 10_000,
  ): Promise<MailMessage | undefined> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const found = this.last(template, to);
      if (found || Date.now() > deadline) return found;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
}

export interface TestApp {
  app: NestExpressApplication;
  mail: CapturingMailTransport;
  prisma: PrismaService;
  close(): Promise<void>;
}

export async function createTestApp(): Promise<TestApp> {
  // Imported lazily so `setup-env.ts` has already pointed the env at the test infra.
  const { AppModule } = await import('@/app.module');
  const { configureApp } = await import('@/bootstrap');
  const mail = new CapturingMailTransport();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailTransport)
    .useValue(mail)
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.init();
  return {
    app,
    mail,
    prisma: app.get(PrismaService),
    close: () => app.close(),
  };
}

/** Deletes all rows (fast reset between files, keeps the schema). */
export async function resetDatabase(prisma: PrismaService): Promise<void> {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE ${list} RESTART IDENTITY CASCADE`);
}

/**
 * Cookie-carrying browser-like client: keeps `Set-Cookie` values and echoes the CSRF
 * cookie in `x-csrf-token` on unsafe methods, like the web app does.
 */
export class BrowserClient {
  readonly cookies = new Map<string, string>();

  constructor(private readonly app: INestApplication) {}

  private store(res: Response): Response {
    const raw = res.headers['set-cookie'] as unknown;
    const list = Array.isArray(raw) ? (raw as string[]) : typeof raw === 'string' ? [raw] : [];
    for (const header of list) {
      const [pair = '', ...attrs] = header.split(';');
      const index = pair.indexOf('=');
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      const expired = attrs.some((a) => /expires=thu, 01 jan 1970/i.test(a.trim()));
      if (!value || expired) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
    return res;
  }

  private cookieHeader(): string {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  }

  async get(path: string): Promise<Response> {
    return this.store(
      await request(this.app.getHttpServer()).get(path).set('Cookie', this.cookieHeader()),
    );
  }

  async send(
    method: 'post' | 'patch' | 'put' | 'delete',
    path: string,
    body?: object,
    options: { csrf?: boolean } = {},
  ): Promise<Response> {
    let req = request(this.app.getHttpServer())[method](path).set('Cookie', this.cookieHeader());
    const csrf = this.cookies.get(AUTH_COOKIES.csrf);
    if (options.csrf !== false && csrf) req = req.set(CSRF_HEADER, decodeURIComponent(csrf));
    return this.store(await (body ? req.send(body) : req));
  }

  post(path: string, body?: object, options?: { csrf?: boolean }): Promise<Response> {
    return this.send('post', path, body, options);
  }
}

export const API = '/api/v1';
