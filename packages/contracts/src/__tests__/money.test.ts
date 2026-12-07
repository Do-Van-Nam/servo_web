import { describe, expect, it } from 'vitest';
import { computeTotals, formatMoney, initials, orderCode } from '../money';
import { PlaceWebOrderRequestSchema } from '../orders';
import { PhoneSchema } from '../common';

describe('money', () => {
  it('computes VAT on food only', () => {
    expect(computeTotals(230_000, 0.08, 25_000)).toEqual({
      subtotal: 230_000,
      deliveryFee: 25_000,
      vat: 18_400,
      total: 273_400,
    });
  });

  it('formats like the design in both languages', () => {
    expect(formatMoney(185_000, 'vi')).toBe('185.000đ');
    expect(formatMoney(185_000, 'en')).toBe('185,000 ₫');
  });

  it('builds human codes', () => {
    expect(orderCode(1051, 'WEB')).toBe('W1051');
    expect(orderCode(1042, 'POS')).toBe('1042');
    expect(initials('Nguyễn Thị Linh')).toBe('TL');
  });
});

describe('schemas', () => {
  it('normalises Vietnamese phone numbers', () => {
    expect(PhoneSchema.parse('0903 118 274')).toBe('0903118274');
    expect(PhoneSchema.safeParse('12345').success).toBe(false);
  });

  it('requires an address for delivery orders', () => {
    const base = {
      fulfilment: 'DELIVERY',
      customerName: 'An',
      customerPhone: '0903118274',
      paymentMethod: 'CASH',
      lines: [{ dishId: '0190a7a4-7c1e-7cc0-8c2a-9f0d6b1c2d3e', qty: 1 }],
    };
    expect(PlaceWebOrderRequestSchema.safeParse(base).success).toBe(false);
    expect(
      PlaceWebOrderRequestSchema.safeParse({ ...base, deliveryAddress: '12 Lê Lợi, Quận 1' })
        .success,
    ).toBe(true);
    expect(PlaceWebOrderRequestSchema.safeParse({ ...base, fulfilment: 'PICKUP' }).success).toBe(
      true,
    );
  });
});
