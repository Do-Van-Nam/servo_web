import { type Clock } from '@/core/clock/clock';
import { type PasswordHasher } from '@/core/crypto/password-hasher';
import { type UnitOfWork } from '@/core/database/unit-of-work';
import { type Notifier, type NotifyCommand } from '@/core/notify/notifier.port';

/** Controllable clock. */
export class FakeClock implements Clock {
  constructor(public current = new Date('2026-12-07T10:00:00.000Z')) {}

  now(): Date {
    return new Date(this.current);
  }

  advance(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}

/** Deterministic, fast stand-in for argon2. */
export class FakeHasher implements PasswordHasher {
  hash(plain: string): Promise<string> {
    return Promise.resolve(`hashed:${plain}`);
  }

  verify(hashed: string, plain: string): Promise<boolean> {
    return Promise.resolve(hashed === `hashed:${plain}`);
  }
}

export class FakeUnitOfWork implements UnitOfWork {
  run<T>(work: () => Promise<T>): Promise<T> {
    return work();
  }
}

export class RecordingNotifier implements Notifier {
  readonly sent: NotifyCommand[] = [];

  notify(command: NotifyCommand): Promise<void> {
    this.sent.push(command);
    return Promise.resolve();
  }
}
