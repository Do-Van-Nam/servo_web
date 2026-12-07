import { describe, expect, it } from 'vitest';
import { validationKey } from './form';

describe('validationKey', () => {
  it('prefers a known contract message', () => {
    expect(validationKey({ type: 'custom', message: 'invalid_phone' })).toBe('invalid_phone');
  });
  it('falls back to the zod issue code', () => {
    expect(validationKey({ type: 'too_small', message: 'Too small: expected >= 1' })).toBe(
      'too_small',
    );
  });
  it('defaults to invalid', () => {
    expect(validationKey({ type: 'custom', message: 'whatever' })).toBe('invalid');
  });
});
