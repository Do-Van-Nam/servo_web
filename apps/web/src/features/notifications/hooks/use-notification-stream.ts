'use client';

import { NotificationEventSchema, RealtimeEvent } from '@servo/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from '@/components/ui/toast';
import { useEventSource } from '@/core/realtime/use-event-source';
import { useRouter } from '@/i18n/navigation';
import { notificationKeys, notificationListRoot } from '../api/notifications-api';
import { useNotificationText } from './use-notification-text';

/**
 * Live notifications over SSE (`GET /notifications/events`): updates the unread badge from the
 * event payload, refreshes cached lists and shows a toast that opens the notification link.
 */
export function useNotificationStream(enabled: boolean) {
  const queryClient = useQueryClient();
  const text = useNotificationText();
  const router = useRouter();
  const t = useTranslations('notifications');

  return useEventSource(
    '/notifications/events',
    {
      [RealtimeEvent.NOTIFICATION_CREATED]: (data) => {
        const parsed = NotificationEventSchema.safeParse(data);
        if (!parsed.success) return;
        const { notification, unread } = parsed.data;
        queryClient.setQueryData(notificationKeys.unread, { count: unread });
        void queryClient.invalidateQueries({ queryKey: [notificationListRoot] });
        const { title } = text(notification);
        const link = notification.link;
        toast.info(
          title,
          link
            ? {
                action: {
                  label: t('open'),
                  onClick: () => {
                    router.push(link);
                  },
                },
              }
            : {},
        );
      },
    },
    {
      enabled,
      // Events may have been missed while disconnected: refetch the count on every (re)connect.
      onOpen: () => {
        void queryClient.invalidateQueries({ queryKey: notificationKeys.unread });
      },
    },
  );
}
