import { type Locale, type RestaurantInfo } from '@servo/contracts';

/** schema.org `Restaurant` structured data for the home page. */
export function RestaurantJsonLd({
  info,
  siteUrl,
  locale,
  description,
}: {
  info: RestaurantInfo | null;
  siteUrl: string;
  locale: Locale;
  description: string;
}) {
  if (!info) return null;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: info.name,
    description,
    url: siteUrl,
    telephone: info.hotline,
    servesCuisine: 'Vietnamese',
    priceRange: '₫₫',
    acceptsReservations: true,
    hasMenu: `${siteUrl}${locale === 'vi' ? '' : '/en'}/menu`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: locale === 'vi' ? info.addressVi : info.addressEn,
      addressCountry: 'VN',
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: info.openTime,
      closes: info.closeTime,
    },
  };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output with `<` escaped cannot break out of the script element.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
