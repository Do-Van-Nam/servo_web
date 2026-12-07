import type { Locale } from './enums';

export const DEFAULT_VAT_RATE = 0.08;

export interface Totals {
  subtotal: number;
  deliveryFee: number;
  vat: number;
  total: number;
}

/** VAT applies to food only (not the delivery fee), rounded to the nearest đồng. */
export function computeTotals(subtotal: number, vatRate: number, deliveryFee = 0): Totals {
  const vat = Math.round(subtotal * vatRate);
  return { subtotal, deliveryFee, vat, total: subtotal + deliveryFee + vat };
}

/** `185.000đ` in Vietnamese, `185,000 ₫` in English (matches the design). */
export function formatMoney(amount: number, locale: Locale): string {
  return locale === 'vi'
    ? `${amount.toLocaleString('vi-VN')}đ`
    : `${amount.toLocaleString('en-US')} ₫`;
}

/** Order code shown to people: web orders are prefixed with `W`. */
export function orderCode(number: number, source: 'POS' | 'QR' | 'WEB'): string {
  return source === 'WEB' ? `W${number}` : String(number);
}

export function receiptCode(number: number): string {
  return `HD${number}`;
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase();
}
