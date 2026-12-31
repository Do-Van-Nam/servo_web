import { fileURLToPath } from 'node:url';
import bundleAnalyzer from '@next/bundle-analyzer';
import { loadEnvConfig } from '@next/env';
import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

// The monorepo keeps one shared `.env` at the root (see .env.example). Shell / CI values win.
loadEnvConfig(repoRoot, process.env.NODE_ENV !== 'production');

/** Image host allowed for `next/image` (dish photos served from S3 / RustFS). */
function remoteImagePatterns(): NonNullable<NextConfig['images']>['remotePatterns'] {
  const raw = process.env.NEXT_PUBLIC_S3_PUBLIC_URL ?? process.env.S3_PUBLIC_URL;
  if (!raw) return [];
  const url = new URL(raw);
  return [
    {
      protocol: url.protocol === 'https:' ? 'https' : 'http',
      hostname: url.hostname,
      ...(url.port ? { port: url.port } : {}),
      pathname: `${url.pathname.replace(/\/$/, '')}/**`,
    },
  ];
}

/**
 * When the public API URL is on the site's own origin (web and API on unrelated domains, e.g.
 * `*.vercel.app` + `*.onrender.com`), Next proxies it to `API_INTERNAL_URL` so the API's
 * `SameSite=Lax` cookies stay first-party.
 */
function apiRewrites(): { source: string; destination: string }[] {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const publicApi = process.env.NEXT_PUBLIC_API_URL;
  const internalApi = process.env.API_INTERNAL_URL;
  if (!site || !publicApi || !internalApi) return [];
  const publicUrl = new URL(publicApi);
  if (publicUrl.origin !== new URL(site).origin) return [];
  if (publicUrl.origin === new URL(internalApi).origin) {
    throw new Error('API_INTERNAL_URL must not point at the web origin (rewrite loop)');
  }
  return [
    {
      source: `${publicUrl.pathname.replace(/\/$/, '')}/:path*`,
      destination: `${internalApi.replace(/\/$/, '')}/:path*`,
    },
  ];
}

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  // Trace files from the whole monorepo so the standalone bundle includes workspace packages.
  outputFileTracingRoot: repoRoot,
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@servo/api-client', '@servo/contracts', '@servo/design-tokens'],
  images: { remotePatterns: remoteImagePatterns() },
  rewrites() {
    return Promise.resolve(apiRewrites());
  },
  headers() {
    return Promise.resolve([{ source: '/:path*', headers: securityHeaders }]);
  },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');
const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' });

const config = withBundleAnalyzer(withNextIntl(nextConfig));

// Source maps are uploaded only when Sentry is configured for the build.
export default process.env.NEXT_PUBLIC_SENTRY_DSN
  ? withSentryConfig(config, {
      silent: true,
      ...(process.env.SENTRY_ORG ? { org: process.env.SENTRY_ORG } : {}),
      ...(process.env.SENTRY_PROJECT ? { project: process.env.SENTRY_PROJECT } : {}),
      ...(process.env.SENTRY_AUTH_TOKEN ? { authToken: process.env.SENTRY_AUTH_TOKEN } : {}),
    })
  : config;
