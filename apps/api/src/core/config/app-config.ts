import { type Env } from './env.schema';

/**
 * Typed, validated configuration. Inject `AppConfig` and read `config.env.X`;
 * never read `process.env` outside `core/config`.
 */
export class AppConfig {
  constructor(readonly env: Env) {}

  get isProduction(): boolean {
    return this.env.NODE_ENV === 'production';
  }

  get isTest(): boolean {
    return this.env.NODE_ENV === 'test';
  }

  get webPushEnabled(): boolean {
    return Boolean(
      this.env.WEB_PUSH_ENABLED && this.env.VAPID_PUBLIC_KEY && this.env.VAPID_PRIVATE_KEY,
    );
  }
}
