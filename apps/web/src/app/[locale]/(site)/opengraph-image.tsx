import { colorsDark } from '@servo/design-tokens';
import { ImageResponse } from 'next/og';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { getRestaurantInfo } from '@/core/restaurant/restaurant-info';
import { type AppLocale, routing } from '@/i18n/routing';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

type Params = { locale: string } | Promise<{ locale: string }>;

async function localeOf(params: Params): Promise<AppLocale> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
}

export async function generateImageMetadata({ params }: { params: Params }) {
  const t = await getTranslations({ locale: await localeOf(params), namespace: 'seo' });
  return [{ id: 'home', alt: t('ogAlt'), size, contentType }];
}

/** Open Graph card for the home page (and, inherited, the public site). */
export default async function OpengraphImage({ params }: { params: Params }) {
  const locale = await localeOf(params);
  const [t, info] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getRestaurantInfo(),
  ]);
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background: colorsDark.app,
        color: colorsDark.primary,
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            background: colorsDark.accent,
            color: colorsDark['on-accent'],
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 40,
            fontWeight: 800,
          }}
        >
          S
        </div>
        <div style={{ fontSize: 40, fontWeight: 800 }}>{info?.name ?? 'Servo'}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
          {t('heroTitle')}
        </div>
        <div style={{ fontSize: 32, color: colorsDark.secondary }}>{t('metaDescription')}</div>
      </div>
    </div>,
    size,
  );
}
