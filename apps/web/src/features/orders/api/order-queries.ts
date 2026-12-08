'use client';

import {
  getPublicOrdersTrackQueryKey,
  usePublicOrdersMine,
  usePublicOrdersMyOrders,
  usePublicOrdersTrack,
} from '@servo/api-client';
import { type Order } from '@servo/contracts';

/** A guest order by code + tracking token, seeded with the server-rendered copy. */
export function useTrackedOrder(code: string, token: string, initial: Order) {
  return usePublicOrdersTrack(
    code,
    { token },
    { query: { initialData: initial, staleTime: 10_000 } },
  );
}

export const trackedOrderKey = (code: string, token: string) =>
  getPublicOrdersTrackQueryKey(code, { token });

const OPEN_POLL_MS = 20_000;

/** Orders remembered by this browser (`sv_orders` cookie), polled while one is still open. */
export function useGuestOrders() {
  return usePublicOrdersMine({
    query: {
      refetchInterval: (query) =>
        (query.state.data ?? []).some((o) => o.status !== 'SERVED' && o.status !== 'CANCELLED')
          ? OPEN_POLL_MS
          : false,
    },
  });
}

/** Signed-in customer's history (first page). Only enabled when a session exists. */
export function useMemberOrders(enabled: boolean) {
  return usePublicOrdersMyOrders(
    { limit: 20 },
    { query: { enabled, refetchInterval: OPEN_POLL_MS } },
  );
}
