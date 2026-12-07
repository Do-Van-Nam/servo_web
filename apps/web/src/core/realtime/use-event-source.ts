'use client';

import { resolveApiUrl } from '@servo/api-client';
import { RealtimeEvent } from '@servo/contracts';
import { useEffect, useRef, useState } from 'react';

export type EventHandlers = Partial<Record<RealtimeEvent, (data: unknown) => void>>;

export type EventSourceStatus = 'connecting' | 'open' | 'closed';

export interface UseEventSourceOptions {
  /** Set false to pause the stream (e.g. while signed out). */
  enabled?: boolean;
  /** Called after every (re)connection — use it to refetch data that may have been missed. */
  onOpen?: () => void;
}

const MAX_BACKOFF_MS = 30_000;

/**
 * Subscribes to an API Server-Sent Events stream (D30) with cookies and exponential
 * reconnect. `path` is relative to the API base, e.g. `/notifications/events`.
 * Handlers receive the parsed JSON payload; keep them stable or not — the latest is used.
 *
 * ```ts
 * useEventSource('/events/staff', {
 *   [RealtimeEvent.ORDER_CREATED]: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
 * });
 * ```
 */
export function useEventSource(
  path: string | null,
  handlers: EventHandlers,
  options: UseEventSourceOptions = {},
): EventSourceStatus {
  const { enabled = true } = options;
  const handlersRef = useRef(handlers);
  const onOpenRef = useRef(options.onOpen);
  const [status, setStatus] = useState<EventSourceStatus>('connecting');

  useEffect(() => {
    handlersRef.current = handlers;
    onOpenRef.current = options.onOpen;
  });

  useEffect(() => {
    if (!path || !enabled || typeof EventSource === 'undefined') return;
    let source: EventSource | null = null;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;

    const dispatch = (event: MessageEvent<string>) => {
      const handler = handlersRef.current[event.type as RealtimeEvent];
      if (!handler) return;
      try {
        handler(JSON.parse(event.data) as unknown);
      } catch {
        handler(event.data);
      }
    };

    const connect = () => {
      setStatus('connecting');
      source = new EventSource(resolveApiUrl(path), { withCredentials: true });
      for (const name of Object.values(RealtimeEvent)) {
        source.addEventListener(name, dispatch);
      }
      source.onopen = () => {
        attempt = 0;
        setStatus('open');
        onOpenRef.current?.();
      };
      source.onerror = () => {
        source?.close();
        if (disposed) return;
        setStatus('closed');
        const delay = Math.min(1_000 * 2 ** attempt, MAX_BACKOFF_MS);
        attempt += 1;
        timer = setTimeout(connect, delay);
      };
    };

    connect();
    return () => {
      disposed = true;
      clearTimeout(timer);
      source?.close();
    };
  }, [path, enabled]);

  return status;
}
