import { type NotificationType, type Role } from '@servo/contracts';

/** Who receives a notification: explicit users and/or every active staff member of the roles. */
export interface NotifyRecipients {
  userIds?: readonly string[];
  roles?: readonly Role[];
}

export interface NotifyCommand {
  type: NotificationType;
  recipients: NotifyRecipients;
  /** i18n params rendered into `notifications.<type>.title|body` (D33). */
  params: Record<string, string | number>;
  /** Relative web path opened on click, e.g. `/admin/kitchen`. */
  link?: string | null;
}

/**
 * Port used by any feature to raise a notification. Implemented by the notifications module
 * (stores rows, then fans out through the `notifications` queue to in-app / email / push).
 * Must never throw because of a delivery problem: callers fire it after their own commit.
 */
export interface Notifier {
  notify(command: NotifyCommand): Promise<void>;
}

export const NOTIFIER = Symbol('Notifier');
