'use client';

import { useReservationsAvailability, useReservationsCreate } from '@servo/api-client';
import { type Zone } from '@servo/contracts';

/** Free / full slots for a date, party size and zone (re-checked every minute). */
export function useAvailability(date: string, partySize: number, zone: Zone) {
  return useReservationsAvailability(
    { date, partySize, zone },
    { query: { staleTime: 30_000, refetchInterval: 60_000, placeholderData: (prev) => prev } },
  );
}

export const useCreateReservation = () => useReservationsCreate();
