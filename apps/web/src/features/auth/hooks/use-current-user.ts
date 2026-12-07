'use client';

import { type User } from '@servo/contracts';
import { useQuery } from '@tanstack/react-query';
import { authKeys, fetchCurrentUser } from '../api/auth-api';

/** Signed-in user on the client (`null` when signed out). Cached for the whole app. */
export function useCurrentUser(initialUser?: User | null) {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchCurrentUser,
    staleTime: 5 * 60_000,
    ...(initialUser !== undefined ? { initialData: initialUser } : {}),
  });
}
