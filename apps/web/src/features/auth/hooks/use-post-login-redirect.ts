'use client';

import { type Role } from '@servo/contracts';
import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { useRouter } from '@/i18n/navigation';
import { safeNextPath } from '@/lib/safe-redirect';

/** Where a role lands after signing in when no `next` is given. */
export function homeForRole(role: Role): string {
  if (role === 'MANAGER' || role === 'ADMIN') return '/admin';
  if (role === 'CHEF') return '/admin/kitchen';
  return '/';
}

/** Navigates to the validated `?next=` path (same-origin only) or the role's home. */
export function usePostLoginRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next');
  return useCallback(
    (role: Role | null) => {
      const target = safeNextPath(next, role ? homeForRole(role) : '/');
      router.replace(target);
      router.refresh();
    },
    [next, router],
  );
}
