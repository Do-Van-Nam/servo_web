import { type NotificationChannel, type Role } from '@servo/contracts';
import { describe, expect, it } from 'vitest';
import { QueueUnavailableError } from '@/core/queue/queue.constants';
import {
  type DeliveryContext,
  type NotificationChannelAdapter,
  type NotificationParams,
  type Recipient,
  type StoredNotification,
} from '../domain/notification';
import {
  type NotificationPage,
  type NotificationRepository,
  type RecipientDirectory,
} from '../domain/repositories';
import { DispatchNotificationUseCase } from './dispatch-notification.use-case';
import { NotifyService } from './notify.service';
import { type DispatchJob, type DispatchQueue } from './ports';

class MemoryNotifications implements NotificationRepository {
  readonly rows: StoredNotification[] = [];
  createMany(
    rows: {
      id: string;
      userId: string;
      type: StoredNotification['type'];
      params: NotificationParams;
      link: string | null;
    }[],
  ) {
    this.rows.push(...rows.map((r) => ({ ...r, readAt: null, createdAt: new Date() })));
    return Promise.resolve();
  }
  findById(id: string) {
    return Promise.resolve(this.rows.find((r) => r.id === id) ?? null);
  }
  list(): Promise<NotificationPage> {
    return Promise.resolve({ items: this.rows, nextCursorId: null });
  }
  unreadCount(userId: string) {
    return Promise.resolve(this.rows.filter((r) => r.userId === userId && !r.readAt).length);
  }
  markRead() {
    return Promise.resolve(true);
  }
  markAllRead() {
    return Promise.resolve();
  }
}

const recipients: Recipient[] = [
  { id: 'chef', email: 'chef@servo.local', locale: 'vi', overrides: [], pushSubscriptions: 1 },
  {
    id: 'manager',
    email: 'manager@servo.local',
    locale: 'en',
    overrides: [{ type: 'ORDER_READY', channel: 'IN_APP', enabled: false }],
    pushSubscriptions: 0,
  },
];

const directory: RecipientDirectory = {
  resolve: (_ids: readonly string[], roles: readonly Role[]) =>
    Promise.resolve(roles.length ? recipients : []),
  findOne: (id: string) => Promise.resolve(recipients.find((r) => r.id === id) ?? null),
};

class RecordingChannel implements NotificationChannelAdapter {
  readonly delivered: string[] = [];
  constructor(readonly channel: NotificationChannel) {}
  deliver(ctx: DeliveryContext) {
    this.delivered.push(ctx.recipient.id);
    return Promise.resolve();
  }
}

const build = (queue: DispatchQueue) => {
  const notifications = new MemoryNotifications();
  const channels = [
    new RecordingChannel('IN_APP'),
    new RecordingChannel('EMAIL'),
    new RecordingChannel('PUSH'),
  ];
  const dispatcher = new DispatchNotificationUseCase(notifications, directory, channels);
  const service = new NotifyService(
    directory,
    notifications,
    queue,
    { enabled: true, publicKey: 'k' },
    dispatcher,
  );
  return { service, notifications, channels };
};

describe('NotifyService', () => {
  it('stores one row per recipient and enqueues one job per enabled channel', async () => {
    const jobs: DispatchJob[] = [];
    const { service, notifications } = build({
      enqueue: (job) => (jobs.push(job), Promise.resolve()),
    });
    await service.notify({
      type: 'ORDER_READY',
      recipients: { roles: ['CHEF'] },
      params: { code: '1042' },
    });
    expect(notifications.rows).toHaveLength(2);
    // chef: IN_APP + PUSH; manager: IN_APP disabled, no push subscription → nothing.
    expect(jobs.map((j) => j.channel).sort()).toEqual(['IN_APP', 'PUSH']);
  });

  it('delivers inline when the queue is unavailable', async () => {
    const { service, channels } = build({
      enqueue: () => Promise.reject(new QueueUnavailableError('notifications', 'redis is end')),
    });
    await service.notify({
      type: 'ORDER_CREATED',
      recipients: { roles: ['CHEF'] },
      params: { code: '1043' },
    });
    expect(channels[0]?.delivered.sort()).toEqual(['chef', 'manager']);
  });

  it('never throws even when storage fails', async () => {
    const { service, notifications } = build({ enqueue: () => Promise.resolve() });
    notifications.createMany = () => Promise.reject(new Error('db down'));
    await expect(
      service.notify({ type: 'ORDER_CREATED', recipients: { roles: ['CHEF'] }, params: {} }),
    ).resolves.toBeUndefined();
  });
});
