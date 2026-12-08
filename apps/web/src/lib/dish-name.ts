import { type Locale } from '@servo/contracts';

interface Named {
  nameVi: string;
  nameEn: string;
}

/** Name in the reader's language (design: title = current language). */
export const dishName = (dish: Named, locale: Locale): string =>
  locale === 'vi' ? dish.nameVi : dish.nameEn;

/** Secondary line under the title = the other language (design `dSub`). */
export const dishSubtitle = (dish: Named, locale: Locale): string =>
  locale === 'vi' ? dish.nameEn : dish.nameVi;
