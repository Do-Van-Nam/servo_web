import { describe, expect, it } from 'vitest';
import { nextTableStatus } from './table-lifecycle';

describe('nextTableStatus', () => {
  it('FREE → SERVING on the first order', () => {
    expect(nextTableStatus('FREE', 'order_placed')).toBe('SERVING');
    expect(nextTableStatus('SERVING', 'order_placed')).toBe('SERVING');
  });
  it('keeps BILLING when guests order more after asking for the bill', () => {
    expect(nextTableStatus('BILLING', 'order_placed')).toBe('BILLING');
  });
  it('requests the bill only on an occupied table', () => {
    expect(nextTableStatus('SERVING', 'bill_requested')).toBe('BILLING');
    expect(nextTableStatus('FREE', 'bill_requested')).toBe('FREE');
  });
  it('frees the table once paid', () => {
    expect(nextTableStatus('BILLING', 'paid')).toBe('FREE');
    expect(nextTableStatus('SERVING', 'paid')).toBe('FREE');
  });
});
