import type { MetadataRoute } from 'next';
import { env } from '@/core/env';

const PRIVATE = ['/admin', '/account', '/notifications', '/orders/', '/t/', '/dev/'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE.flatMap((path) => [path, `/en${path}`]),
      },
    ],
    sitemap: `${env.NEXT_PUBLIC_SITE_URL}/sitemap.xml`,
  };
}
