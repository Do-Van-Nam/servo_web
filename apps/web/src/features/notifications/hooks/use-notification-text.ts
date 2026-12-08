'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { type NotificationItem } from '../api/notifications-api';

type Params = NotificationItem['params'];
const SECURITY_EVENTS = ['password_changed'] as const;
const isSecurityEvent = (v: unknown): v is (typeof SECURITY_EVENTS)[number] =>
  (SECURITY_EVENTS as readonly unknown[]).includes(v);

/**
 * Renders a stored notification (i18n key + params, D33) in the reader's language. Derives the
 * same extra params as the API's email/push copy: `where` ("bàn B05" / "đơn online") from
 * `table`, and a readable `event` for security notices.
 */
export function useNotificationText() {
  const t = useTranslations('notifications');
  return useCallback(
    (n: Pick<NotificationItem, 'type' | 'params'>) => {
      const params: Params = { ...n.params };
      if (params.where === undefined) {
        params.where = params.table ? t('where.table', { table: params.table }) : t('where.online');
      }
      if (isSecurityEvent(params.event)) params.event = t(`securityEvents.${params.event}`);
      return { title: t(`${n.type}.title`, params), body: t(`${n.type}.body`, params) };
    },
    [t],
  );
}
