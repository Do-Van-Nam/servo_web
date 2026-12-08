import { type RestaurantInfo } from '@servo/contracts';
import { getLocale, getTranslations } from 'next-intl/server';

/** Hours · address · hotline tiles under the hero. Hidden when the API is unreachable. */
export async function InfoTiles({ info }: { info: RestaurantInfo | null }) {
  if (!info) return null;
  const t = await getTranslations('home');
  const locale = await getLocale();
  const items = [
    { label: t('hours'), value: `${info.openTime} – ${info.closeTime}` },
    { label: t('address'), value: locale === 'vi' ? info.addressVi : info.addressEn },
    { label: t('hotline'), value: info.hotline, href: `tel:${info.hotline.replace(/\s/g, '')}` },
  ];
  return (
    <section className="mx-auto grid max-w-site gap-3 px-6 pt-7 grid-fit-55">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col gap-1.5 rounded-panel bg-surface-1 px-5 py-4.5"
        >
          <div className="text-caption font-semibold uppercase tracking-label text-secondary">
            {item.label}
          </div>
          {item.href ? (
            <a href={item.href} className="focus-ring text-body-md font-bold hover:underline">
              {item.value}
            </a>
          ) : (
            <div className="text-body-md font-bold">{item.value}</div>
          )}
        </div>
      ))}
    </section>
  );
}
