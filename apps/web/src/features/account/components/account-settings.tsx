'use client';

import { usePushSubscribe, usePushUnsubscribe, usePushVapidPublicKey } from '@servo/api-client';
import { BellRing, Monitor, Smartphone } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { toast } from '@/components/ui/toast';
import { env } from '@/core/env';
import { useErrorMessage } from '@/core/errors';
import { cn } from '@/lib/utils';
import { usePrefs, useSessions } from '../api/account-api';
import {
  PREF_CHANNELS,
  PREF_TYPES,
  type PrefChannel,
  type PrefType,
  toggleCell,
  toItems,
  toMatrix,
} from '../lib/prefs';
import {
  currentSubscription,
  getRegistration,
  pushSupport,
  subscriptionBody,
  urlBase64ToUint8Array,
} from '../lib/push';
import { SectionTitle } from './account-forms';

const isMobile = (ua: string | null) => (ua ? /mobile|android|iphone|ipad/i.test(ua) : false);

/** Short "Chrome · Windows" style label from a user agent. */
function deviceLabel(ua: string | null): string | null {
  if (!ua) return null;
  const browser = /edg\//i.test(ua)
    ? 'Edge'
    : /chrome\//i.test(ua)
      ? 'Chrome'
      : /firefox\//i.test(ua)
        ? 'Firefox'
        : /safari\//i.test(ua)
          ? 'Safari'
          : null;
  const os = /windows/i.test(ua)
    ? 'Windows'
    : /android/i.test(ua)
      ? 'Android'
      : /iphone|ipad|ios/i.test(ua)
        ? 'iOS'
        : /mac os/i.test(ua)
          ? 'macOS'
          : /linux/i.test(ua)
            ? 'Linux'
            : null;
  return [browser, os].filter(Boolean).join(' · ') || null;
}

export function SessionsList() {
  const t = useTranslations('account.sessions');
  const format = useFormatter();
  const errorMessage = useErrorMessage();
  const { sessions, revoke } = useSessions();

  return (
    <Card padding="lg" className="flex flex-col gap-4">
      <SectionTitle>{t('title')}</SectionTitle>
      {sessions.isPending ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-14 rounded-row" />
          <Skeleton className="h-14 rounded-row" />
        </div>
      ) : (sessions.data ?? []).length === 0 ? (
        <EmptyState variant="plain" title={t('empty')} />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {(sessions.data ?? []).map((s) => {
            const Icon = isMobile(s.userAgent) ? Smartphone : Monitor;
            return (
              <li key={s.id} className="flex items-center gap-3 rounded-row bg-surface-2 px-4 py-3">
                <Icon aria-hidden className="size-5 shrink-0 text-secondary" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-body-sm font-bold">
                    {deviceLabel(s.userAgent) ?? t('unknownDevice')}
                    {s.current ? (
                      <span className="ml-2 text-caption font-semibold text-success">
                        {t('current')}
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate text-caption text-secondary">
                    {t('lastUsed', { time: format.relativeTime(new Date(s.lastUsedAt)) })}
                    {s.ip ? ` · ${s.ip}` : ''}
                  </span>
                </div>
                {s.current ? null : (
                  <Button
                    variant="outline"
                    size="sm"
                    loading={revoke.isPending && revoke.variables.id === s.id}
                    onClick={() => {
                      revoke.mutate(
                        { id: s.id },
                        {
                          onSuccess: () => toast.success(t('revoked')),
                          onError: (error) => toast.error(errorMessage(error)),
                        },
                      );
                    }}
                  >
                    {t('revoke')}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export function NotificationPrefsMatrix() {
  const t = useTranslations('account.notificationPrefs');
  const errorMessage = useErrorMessage();
  const { prefs, save } = usePrefs();

  const toggle = (type: PrefType, channel: PrefChannel) => {
    if (!prefs.data) return;
    const next = toggleCell(toMatrix(prefs.data.items), type, channel);
    save.mutate(
      { data: { items: toItems(next) } },
      {
        onSuccess: () => toast.success(t('saved')),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const matrix = prefs.data ? toMatrix(prefs.data.items) : null;

  return (
    <Card padding="lg" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <SectionTitle>{t('title')}</SectionTitle>
        <p className="m-0 text-body-sm text-secondary">{t('description')}</p>
      </div>
      {matrix ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-120 border-collapse text-left">
            <thead>
              <tr className="text-label font-bold tracking-wide text-secondary uppercase">
                <th scope="col" className="py-2 pr-3 font-bold">
                  {t('type')}
                </th>
                {PREF_CHANNELS.map((c) => (
                  <th key={c} scope="col" className="w-28 px-2 py-2 text-center font-bold">
                    {t(`channels.${c}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PREF_TYPES.map((type) => (
                <tr key={type} className="border-t border-surface-2">
                  <th scope="row" className="py-3 pr-3 text-body-sm font-semibold">
                    {t(`types.${type}`)}
                  </th>
                  {PREF_CHANNELS.map((channel) => (
                    <td key={channel} className="px-2 py-3 text-center">
                      <input
                        type="checkbox"
                        data-testid={`pref-${type}-${channel}`}
                        aria-label={`${t(`types.${type}`)} · ${t(`channels.${channel}`)}`}
                        checked={matrix[type][channel]}
                        onChange={() => {
                          toggle(type, channel);
                        }}
                        className="focus-ring size-5 cursor-pointer accent-(--color-accent)"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Skeleton className="h-64 rounded-card" />
      )}
      <PushToggle />
    </Card>
  );
}

type PushState = 'loading' | 'unsupported' | 'denied' | 'off' | 'on';

export function PushToggle() {
  const t = useTranslations('account.notificationPrefs.push');
  const errorMessage = useErrorMessage();
  const [state, setState] = useState<PushState>('loading');
  const [busy, setBusy] = useState(false);
  const configuredKey = env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapid = usePushVapidPublicKey({ query: { enabled: !configuredKey, staleTime: Infinity } });
  const subscribe = usePushSubscribe();
  const unsubscribe = usePushUnsubscribe();
  const publicKey = configuredKey ?? (vapid.data?.enabled ? vapid.data.publicKey : null);
  const unavailable = !configuredKey && vapid.isSuccess && !publicKey;

  useEffect(() => {
    let cancelled = false;
    const detect = async () => {
      if (pushSupport() !== 'supported') return 'unsupported' as const;
      if (Notification.permission === 'denied') return 'denied' as const;
      return (await currentSubscription()) ? ('on' as const) : ('off' as const);
    };
    void detect()
      .catch(() => 'off' as const)
      .then((s) => {
        if (!cancelled) setState(s);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const enable = async () => {
    if (!publicKey) return;
    setBusy(true);
    try {
      // Permission prompt only here, from the user's click.
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'denied' : 'off');
        return;
      }
      const reg = await getRegistration();
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));
      await subscribe.mutateAsync({ data: subscriptionBody(sub) });
      setState('on');
      toast.success(t('enabled'));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const sub = await currentSubscription();
      if (sub) {
        await unsubscribe.mutateAsync({ data: { endpoint: sub.endpoint } });
        await sub.unsubscribe();
      }
      setState('off');
      toast.success(t('disabled'));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const note =
    state === 'unsupported'
      ? t('unsupported')
      : state === 'denied'
        ? t('denied')
        : unavailable
          ? t('unavailable')
          : null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-row bg-surface-2 px-4 py-3.5">
      <BellRing
        aria-hidden
        className={cn('size-5 shrink-0', state === 'on' ? 'text-accent' : 'text-secondary')}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-body-sm font-bold">{t('title')}</span>
        {note ? <span className="text-caption text-secondary">{note}</span> : null}
      </div>
      {state === 'on' ? (
        <Button variant="outline" size="sm" loading={busy} onClick={() => void disable()}>
          {t('disable')}
        </Button>
      ) : state === 'off' ? (
        <Button size="sm" loading={busy} disabled={!publicKey} onClick={() => void enable()}>
          {t('enable')}
        </Button>
      ) : null}
    </div>
  );
}
