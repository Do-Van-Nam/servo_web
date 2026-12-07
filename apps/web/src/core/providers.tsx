'use client';

import { configureApiClient, isApiError } from '@servo/api-client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { type ReactNode, useState } from 'react';
import { env } from '@/core/env';

const MAX_RETRIES = 2;

/** Retry only transient failures: network errors, 5xx and 429. Never 4xx (they will not change). */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  if (!isApiError(error)) return true;
  return error.status === 0 || error.status === 429 || error.status >= 500;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: shouldRetry },
      mutations: { retry: false },
    },
  });
}

let configured = false;

function configureClientOnce(): void {
  if (configured || typeof window === 'undefined') return;
  configured = true;
  configureApiClient({
    baseUrl: env.NEXT_PUBLIC_API_URL,
    onUnauthorized: () => {
      const { pathname, search } = window.location;
      if (/\/(login|register|forgot-password|reset-password|verify-email)/.test(pathname)) return;
      const prefix = /^\/en(\/|$)/.test(pathname) ? '/en' : '';
      const next = encodeURIComponent(`${pathname.slice(prefix.length) || '/'}${search}`);
      // A full navigation is intended: it drops every cached query of the expired session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`${prefix}/login?next=${next}&expired=1`);
    },
  });
}

/** Client-side providers mounted once in the locale layout. */
export function Providers({ children }: { children: ReactNode }) {
  configureClientOnce();
  const [queryClient] = useState(createQueryClient);
  return (
    <ThemeProvider
      attribute="data-theme"
      defaultTheme="dark"
      enableSystem={false}
      themes={['dark', 'light']}
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}
