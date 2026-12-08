import { RealtimeEvent } from '@servo/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import viMessages from '../../../../messages/vi.json';
import { notificationKeys } from '../api/notifications-api';
import { useNotificationStream } from '../hooks/use-notification-stream';
import { useNotificationText } from '../hooks/use-notification-text';
import { badgeLabel } from './notification-bell';

type Handlers = Record<string, (data: unknown) => void>;
const sse = vi.hoisted(() => {
  const state: { handlers: Handlers; onOpen?: () => void } = { handlers: {} };
  return state;
});
const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));

vi.mock('@/core/realtime/use-event-source', () => ({
  useEventSource: (_path: string, handlers: Handlers, opts?: { onOpen?: () => void }) => {
    sse.handlers = handlers;
    sse.onOpen = opts?.onOpen;
  },
}));
vi.mock('@/components/ui/toast', () => ({ toast: toastMock }));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const event = (unread: number) => ({
  notification: {
    id: '0b9a4c1e-6a43-4f3e-9d6b-0c5a2f1e7d10',
    type: 'ORDER_CREATED',
    params: { code: 'A12', table: 'B05' },
    link: '/admin/kitchen',
    readAt: null,
    createdAt: '2026-12-07T12:00:00.000Z',
  },
  unread,
});

function wrapperFor(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="vi" messages={viMessages} timeZone="Asia/Ho_Chi_Minh">
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(notificationKeys.unread, { count: 2 });
  renderHook(() => useNotificationStream(true), { wrapper: wrapperFor(queryClient) });
  return queryClient;
}

describe('notification bell', () => {
  beforeEach(() => vi.clearAllMocks());

  it('formats the badge (hidden at 0, capped at 99+)', () => {
    expect(badgeLabel(0)).toBeNull();
    expect(badgeLabel(-1)).toBeNull();
    expect(badgeLabel(7)).toBe('7');
    expect(badgeLabel(99)).toBe('99');
    expect(badgeLabel(100)).toBe('99+');
  });

  it('updates the unread count from a NOTIFICATION_CREATED event and toasts the title', () => {
    const queryClient = setup();
    act(() => {
      sse.handlers[RealtimeEvent.NOTIFICATION_CREATED]?.(event(3));
    });
    expect(queryClient.getQueryData(notificationKeys.unread)).toEqual({ count: 3 });
    const [title, options] = toastMock.info.mock.calls[0] as [
      string,
      { action?: { label: string } },
    ];
    expect(title).toBe('Đơn mới #A12');
    expect(options.action?.label).toBe('Xem');
  });

  it('derives "where" from the table param like the API copy', () => {
    const { result } = renderHook(() => useNotificationText(), {
      wrapper: wrapperFor(new QueryClient()),
    });
    expect(result.current({ type: 'ORDER_CREATED', params: { code: 'A1', table: 'B05' } })).toEqual(
      {
        title: 'Đơn mới #A1',
        body: 'Bàn B05 · đang chờ bếp nhận',
      },
    );
    expect(result.current({ type: 'ORDER_READY', params: { code: 'W2', table: '' } }).body).toBe(
      'Đơn online · mang ra cho khách',
    );
    expect(
      result.current({ type: 'ACCOUNT_SECURITY', params: { event: 'password_changed' } }).body,
    ).toMatch(/Mật khẩu của bạn vừa được thay đổi/);
  });

  it('ignores malformed events', () => {
    const queryClient = setup();
    act(() => {
      sse.handlers[RealtimeEvent.NOTIFICATION_CREATED]?.({ nope: true });
    });
    expect(queryClient.getQueryData(notificationKeys.unread)).toEqual({ count: 2 });
    expect(toastMock.info).not.toHaveBeenCalled();
  });

  it('refetches the count on (re)connect', () => {
    const queryClient = setup();
    const spy = vi.spyOn(queryClient, 'invalidateQueries');
    act(() => sse.onOpen?.());
    expect(spy).toHaveBeenCalledWith({ queryKey: notificationKeys.unread });
  });
});
