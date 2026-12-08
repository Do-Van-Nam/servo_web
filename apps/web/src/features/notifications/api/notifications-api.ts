'use client';

import {
  getNotificationsListQueryKey,
  getNotificationsUnreadCountQueryKey,
  type NotificationPageDtoOutput,
  notificationsList,
  useNotificationsRead,
  useNotificationsReadAll,
  useNotificationsUnreadCount,
} from '@servo/api-client';
import { type InfiniteData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

export type NotificationItem = NotificationPageDtoOutput['items'][number];

const PAGE_SIZE = 20;

/** Root of every notification list query (all filters / pages), used for invalidation. */
export const notificationListRoot = getNotificationsListQueryKey()[0];

export const notificationKeys = {
  unread: getNotificationsUnreadCountQueryKey(),
  list: (unread: boolean) => [notificationListRoot, 'infinite', { unread }] as const,
};

/** Unread badge count. `enabled` = signed in (avoids a 401 → login redirect for guests). */
export function useUnreadCount(enabled = true) {
  return useNotificationsUnreadCount({ query: { enabled, staleTime: 60_000 } });
}

/** Cursor-paginated list ("Tải thêm"). */
export function useNotificationPages(unread: boolean, limit = PAGE_SIZE, enabled = true) {
  return useInfiniteQuery({
    queryKey: [...notificationKeys.list(unread), limit],
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      notificationsList(
        {
          limit,
          ...(unread ? { unread: 'true' as const } : {}),
          ...(pageParam ? { cursor: pageParam } : {}),
        },
        { signal },
      ),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

type Pages = InfiniteData<NotificationPageDtoOutput, string | undefined>;

/** Marks one / all as read and patches every cached page optimistically. */
export function useMarkRead() {
  const queryClient = useQueryClient();
  const patchPages = (update: (item: NotificationItem) => NotificationItem) => {
    queryClient.setQueriesData<Pages>({ queryKey: [notificationListRoot, 'infinite'] }, (data) =>
      data
        ? {
            ...data,
            pages: data.pages.map((page) => ({ ...page, items: page.items.map(update) })),
          }
        : data,
    );
  };
  const setUnread = (count: number) => {
    queryClient.setQueryData(notificationKeys.unread, { count });
  };
  const now = () => new Date().toISOString();

  const one = useNotificationsRead({
    mutation: {
      onMutate: ({ id }) => {
        patchPages((n) => (n.id === id && !n.readAt ? { ...n, readAt: now() } : n));
      },
      onSuccess: (res) => {
        setUnread(res.count);
      },
      onError: () => {
        void queryClient.invalidateQueries({ queryKey: [notificationListRoot] });
      },
    },
  });
  const all = useNotificationsReadAll({
    mutation: {
      onMutate: () => {
        patchPages((n) => (n.readAt ? n : { ...n, readAt: now() }));
      },
      onSuccess: (res) => {
        setUnread(res.count);
      },
      onError: () => {
        void queryClient.invalidateQueries({ queryKey: [notificationListRoot] });
      },
    },
  });
  return { markRead: one, markAllRead: all };
}
