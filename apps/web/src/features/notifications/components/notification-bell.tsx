'use client';

import { Bell } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';
import { Link, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import {
  type NotificationItem,
  useMarkRead,
  useNotificationPages,
  useUnreadCount,
} from '../api/notifications-api';
import { useNotificationStream } from '../hooks/use-notification-stream';
import { useNotificationText } from '../hooks/use-notification-text';

const LATEST = 5;

/** Badge text: exact up to 99, then `99+`. */
export function badgeLabel(count: number): string | null {
  if (count <= 0) return null;
  return count > 99 ? '99+' : String(count);
}

/**
 * Header bell for signed-in users: unread badge (live over SSE), dropdown with the latest
 * notifications, "mark all read" and a link to `/notifications`.
 */
export function NotificationBell() {
  const t = useTranslations('notifications');
  const format = useFormatter();
  const router = useRouter();
  const text = useNotificationText();
  const unread = useUnreadCount();
  const latest = useNotificationPages(false, LATEST);
  const { markRead, markAllRead } = useMarkRead();
  useNotificationStream(true);

  const count = unread.data?.count ?? 0;
  const badge = badgeLabel(count);
  const items = latest.data?.pages[0]?.items ?? [];

  const open = (n: NotificationItem) => {
    if (!n.readAt) markRead.mutate({ id: n.id });
    if (n.link) router.push(n.link);
  };

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={t('bellLabel', { count })}
        className={cn(buttonVariants({ variant: 'secondary', size: 'icon' }), 'relative')}
      >
        <Bell aria-hidden strokeWidth={1.8} className="size-5" />
        {badge ? (
          <span
            data-testid="notification-badge"
            className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-pill bg-danger-solid px-1.5 text-micro font-extrabold text-on-danger tabular"
          >
            {badge}
          </span>
        ) : null}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 flex w-88 max-w-[calc(100vw-2rem)] flex-col gap-1 rounded-field bg-surface-1 p-2 text-primary shadow-float animate-sw-pop"
        >
          <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-2">
            <DropdownMenu.Label className="text-body-sm font-bold">{t('title')}</DropdownMenu.Label>
            {count > 0 ? (
              <button
                type="button"
                className="focus-ring rounded-thumb px-2 py-1 text-caption font-semibold text-accent-text hover:underline"
                onClick={() => {
                  markAllRead.mutate();
                }}
              >
                {t('markAll')}
              </button>
            ) : null}
          </div>
          {latest.isPending ? (
            <div className="flex flex-col gap-2 p-2">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : items.length === 0 ? (
            <p className="m-0 px-3 py-6 text-center text-ui text-secondary">{t('empty')}</p>
          ) : (
            items.map((n) => {
              const { title, body } = text(n);
              return (
                <DropdownMenu.Item
                  key={n.id}
                  onSelect={() => {
                    open(n);
                  }}
                  className={cn(
                    'flex cursor-pointer select-none gap-3 rounded-thumb px-3 py-2.5 outline-none data-highlighted:bg-surface-2',
                    !n.readAt && 'bg-accent-soft/40',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'mt-1.5 size-2 shrink-0 rounded-pill',
                      n.readAt ? 'bg-transparent' : 'bg-accent-strong',
                    )}
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-ui font-semibold">{title}</span>
                    <span className="line-clamp-2 text-caption text-secondary">{body}</span>
                    <span className="text-micro text-tertiary">
                      {format.relativeTime(new Date(n.createdAt))}
                    </span>
                  </span>
                </DropdownMenu.Item>
              );
            })
          )}
          <DropdownMenu.Separator className="my-1 h-px bg-surface-3" />
          <DropdownMenu.Item asChild>
            <Link
              href="/notifications"
              className="rounded-thumb px-3 py-2 text-center text-ui font-semibold outline-none data-highlighted:bg-surface-2"
            >
              {t('viewAll')}
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
