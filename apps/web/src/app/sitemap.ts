import type { MetadataRoute } from 'next';
import { env } from '@/core/env';
import { localizedPath } from '@/core/seo/metadata';

const PUBLIC_ROUTES = [
  { path: '/', priority: 1, changeFrequency: 'daily' },
  { path: '/menu', priority: 0.9, changeFrequency: 'daily' },
  { path: '/book', priority: 0.8, changeFrequency: 'weekly' },
] as const;

/** Public pages in both locales, each listing its vi/en alternates. */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, env.NEXT_PUBLIC_SITE_URL).toString();
  return PUBLIC_ROUTES.flatMap(({ path, priority, changeFrequency }) =>
    (['vi', 'en'] as const).map((locale) => ({
      url: url(localizedPath(path, locale)),
      changeFrequency,
      priority,
      alternates: {
        languages: { vi: url(localizedPath(path, 'vi')), en: url(localizedPath(path, 'en')) },
      },
    })),
  );
}
