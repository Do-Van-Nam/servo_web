import { describe, expect, it } from 'vitest';
import { CheckoutFormSchema } from './checkout-form';

const valid = {
  fulfilment: 'DELIVERY' as const,
  customerName: 'Nguyễn Văn An',
  customerPhone: '0901 234 567',
  customerEmail: '',
  deliveryAddress: '12 Lê Lợi, Quận 1',
  paymentMethod: 'CASH' as const,
};

const messages = (input: unknown) => {
  const result = CheckoutFormSchema.safeParse(input);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));
};

describe('CheckoutFormSchema', () => {
  it('accepts a complete delivery order and normalizes the phone', () => {
    const parsed = CheckoutFormSchema.parse(valid);
    expect(parsed.customerPhone).toBe('0901234567');
  });

  it('requires an address for delivery but not for pickup', () => {
    expect(messages({ ...valid, deliveryAddress: '' })).toMatchObject({
      deliveryAddress: 'delivery_address_required',
    });
    expect(messages({ ...valid, fulfilment: 'PICKUP', deliveryAddress: '' })).toEqual({});
  });

  it('requires a payment method and a valid phone', () => {
    expect(messages({ ...valid, paymentMethod: undefined })).toMatchObject({
      paymentMethod: 'required',
    });
    expect(messages({ ...valid, customerPhone: '12345' })).toMatchObject({
      customerPhone: 'invalid_phone',
    });
  });

  it('treats an empty e-mail as absent but rejects a malformed one', () => {
    expect(messages({ ...valid, customerEmail: '' })).toEqual({});
    expect(messages({ ...valid, customerEmail: 'nope' })).toMatchObject({
      customerEmail: 'invalid_email',
    });
  });
});
