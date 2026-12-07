import { ErrorCode } from '@servo/contracts';
import { describe, expect, it } from 'vitest';
import { applyOrderAction, isLate, minutesSince } from './order-status';
import { parseOrderCode } from './order-code';

describe('applyOrderAction', () => {
  it('walks the happy path PENDING → COOKING → READY → SERVED', () => {
    expect(applyOrderAction('PENDING', 'accept')).toEqual({
      status: 'COOKING',
      stamp: 'acceptedAt',
    });
    expect(applyOrderAction('COOKING', 'complete')).toEqual({ status: 'READY', stamp: 'readyAt' });
    expect(applyOrderAction('READY', 'serve')).toEqual({ status: 'SERVED', stamp: 'servedAt' });
  });

  it('cancels only pending orders', () => {
    expect(applyOrderAction('PENDING', 'cancel').status).toBe('CANCELLED');
    expect(() => applyOrderAction('COOKING', 'cancel')).toThrow(
      expect.objectContaining({ code: ErrorCode.ORDER_INVALID_TRANSITION, status: 409 }),
    );
  });

  it.each([
    ['PENDING', 'complete'],
    ['PENDING', 'serve'],
    ['COOKING', 'accept'],
    ['SERVED', 'serve'],
    ['CANCELLED', 'accept'],
  ] as const)('rejects %s + %s', (status, action) => {
    expect(() => applyOrderAction(status, action)).toThrow(
      expect.objectContaining({ code: ErrorCode.ORDER_INVALID_TRANSITION }),
    );
  });
});

describe('late detection', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  it('counts whole minutes', () => {
    expect(minutesSince(new Date('2026-12-07T11:44:30Z'), now)).toBe(15);
    expect(minutesSince(new Date('2026-12-07T12:05:00Z'), now)).toBe(0);
  });
  it('flags only kitchen orders past the threshold', () => {
    const createdAt = new Date('2026-12-07T11:40:00Z');
    expect(isLate({ status: 'COOKING', createdAt }, 15, now)).toBe(true);
    expect(isLate({ status: 'READY', createdAt }, 15, now)).toBe(false);
    expect(isLate({ status: 'PENDING', createdAt }, 30, now)).toBe(false);
  });
});

describe('parseOrderCode', () => {
  it('parses POS/QR and web codes', () => {
    expect(parseOrderCode('1042')).toEqual({ number: 1042, web: false });
    expect(parseOrderCode('W1051')).toEqual({ number: 1051, web: true });
    expect(parseOrderCode('w7')).toEqual({ number: 7, web: true });
  });
  it('rejects garbage', () => {
    expect(parseOrderCode('HD12')).toBeNull();
    expect(parseOrderCode('')).toBeNull();
    expect(parseOrderCode('W')).toBeNull();
  });
});
