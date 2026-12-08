'use client';

import { Bell } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadMore, Skeleton } from '@/components/ui/feedback';
import { Segmented } from '@/components/ui/segmented';
import { useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import {
  type NotificationItem,
  useMarkRead,
  useNotificationPages,
  useUnreadCount,
} from '../api/notifications-api';
import { useNotificationText } from '../hooks/use-notification-text';

type Filter = 'all' | 'unread';

/** `/notifications`: cursor list with all / unread filter, mark read, mark all. Live updates come from the header bell stream (it invalidates these queries). */
export function NotificationsList() {
  const t = useTranslations('notifications');
  const tCommon = useTranslations('common');
  const format = useFormatter();
  const router = useRouter();
  const text = useNotificationText();
  const [filter, setFilter] = useState<Filter>('all');
  const pages = useNotificationPages(filter === 'unread');
  const unread = useUnreadCount();
  const { markRead, markAllRead } = useMarkRead();

  const items = pages.data?.pages.flatMap((p) => p.items) ?? [];
  const count = unread.data?.count ?? 0;

  const open = (n: NotificationItem) => {
    if (!n.readAt) markRead.mutate({ id: n.id });
    if (n.link) router.push(n.link);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<Filter>
          label={t('title')}
          value={filter}
          onValueChange={setFilter}
          options={[
            { value: 'all', label: t('filterAll') },
            {
              value: 'unread',
              label: count > 0 ? `${t('filterUnread')} · ${count}` : t('filterUnread'),
            },
          ]}
        />
        <Button
          variant="secondary"
          size="sm"
          disabled={count === 0}
          loading={markAllRead.isPending}
          onClick={() => {
            markAllRead.mutate();
          }}
        >
          {t('markAll')}
        </Button>
      </div>

      {pages.isPending ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-18 rounded-row" />
          ))}
        </div>
      ) : pages.isError ? (
        <ErrorState
          title={tCommon('noData')}
          retryLabel={tCommon('retry')}
          onRetry={() => void pages.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState icon={<Bell aria-hidden className="size-6" />} title={t('empty')} />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {items.map((n) => {
            const { title, body } = text(n);
            return (
              <li
                key={n.id}
                className={cn(
                  'flex items-start gap-3 rounded-row p-4 animate-sw-in',
                  n.readAt ? 'bg-surface-1' : 'bg-accent-soft',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'mt-2 size-2 shrink-0 rounded-pill',
                    n.readAt ? 'bg-surface-3' : 'bg-accent-strong',
                  )}
                />
                <button
                  type="button"
                  onClick={() => {
                    open(n);
                  }}
                  className="focus-ring flex min-w-0 flex-1 flex-col gap-1 rounded-thumb text-left"
                >
                  <span className="text-body-sm font-bold">
                    {!n.readAt ? <span className="sr-only">{t('unread')}: </span> : null}
                    {title}
                  </span>
                  <span className="text-ui text-secondary">{body}</span>
                  <span className="text-caption text-tertiary">
                    {format.dateTime(new Date(n.createdAt), {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </button>
                {!n.readAt ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      markRead.mutate({ id: n.id });
                    }}
                    aria-label={`${t('markRead')}: ${title}`}
                  >
                    {t('markRead')}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <LoadMore
        hasMore={pages.hasNextPage}
        loading={pages.isFetchingNextPage}
        onLoadMore={() => void pages.fetchNextPage()}
        label={tCommon('loadMore')}
      />
    </div>
  );
}
