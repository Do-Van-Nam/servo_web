import { type Locale } from '@servo/contracts';
import type { Metadata } from 'next';

/** URL path of a public route in a locale: Vietnamese has no prefix, English lives under `/en`. */
export function localizedPath(path: string, locale: Locale): string {
  if (locale === 'vi') return path;
  return path === '/' ? '/en' : `/en${path}`;
}

export interface PageMetaInput {
  locale: Locale;
  /** Locale-independent path, e.g. `/menu`. */
  path: string;
  title: string;
  description?: string;
  /** Keep out of search results (tracking links, QR tables). */
  noIndex?: boolean;
  /** Absolute title (skips the `%s · Servo` template), used by the home page. */
  absoluteTitle?: boolean;
}

/**
 * Metadata for a public page: canonical, `hreflang` vi/en alternates (+ x-default) and
 * Open Graph. Relative URLs resolve against `metadataBase` set in the locale layout.
 */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  noIndex,
  absoluteTitle,
}: PageMetaInput): Metadata {
  const canonical = localizedPath(path, locale);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical,
      languages: {
        vi: localizedPath(path, 'vi'),
        en: localizedPath(path, 'en'),
        'x-default': localizedPath(path, 'vi'),
      },
    },
    openGraph: {
      type: 'website',
      siteName: 'Servo',
      title,
      description,
      url: canonical,
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      alternateLocale: locale === 'vi' ? ['en_US'] : ['vi_VN'],
    },
    twitter: { card: 'summary_large_image', title, description },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
