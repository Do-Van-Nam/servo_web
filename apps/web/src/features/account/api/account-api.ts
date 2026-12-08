'use client';

import {
  getAuthSessionsQueryKey,
  getNotificationPrefsGetQueryKey,
  type NotificationPrefsDtoOutput,
  useAuthChangePassword,
  useAuthRevokeSession,
  useAuthSessions,
  useAuthUpdateMe,
  useNotificationPrefsGet,
  useNotificationPrefsUpdate,
} from '@servo/api-client';
import { useQueryClient } from '@tanstack/react-query';

/** Same key as `features/auth` `authKeys.me` (features can't import each other). */
const ME_KEY = ['auth', 'me'] as const;

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useAuthUpdateMe({
    mutation: { onSuccess: (user) => queryClient.setQueryData(ME_KEY, user) },
  });
}

export { useAuthChangePassword as useChangePassword };

export function useSessions() {
  const queryClient = useQueryClient();
  const sessions = useAuthSessions();
  const revoke = useAuthRevokeSession({
    mutation: {
      onSettled: () => queryClient.invalidateQueries({ queryKey: getAuthSessionsQueryKey() }),
    },
  });
  return { sessions, revoke };
}

/** Prefs with optimistic save (cache updated immediately, rolled back on error). */
export function usePrefs() {
  const queryClient = useQueryClient();
  const queryKey = getNotificationPrefsGetQueryKey();
  const prefs = useNotificationPrefsGet();
  const save = useNotificationPrefsUpdate<unknown, { previous?: NotificationPrefsDtoOutput }>({
    mutation: {
      onMutate: async ({ data }) => {
        await queryClient.cancelQueries({ queryKey });
        const previous = queryClient.getQueryData<NotificationPrefsDtoOutput>(queryKey);
        queryClient.setQueryData(queryKey, data);
        return { previous };
      },
      onError: (_error, _vars, context) => {
        if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      },
      onSuccess: (data) => queryClient.setQueryData(queryKey, data),
    },
  });
  return { prefs, save };
}
