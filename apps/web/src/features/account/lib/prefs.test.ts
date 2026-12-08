import { describe, expect, it } from 'vitest';
import { PREF_CHANNELS, PREF_TYPES, toggleCell, toItems, toMatrix } from './prefs';

describe('notification prefs matrix', () => {
  it('fills every type × channel, defaulting missing cells to on', () => {
    const m = toMatrix([{ type: 'ORDER_LATE', channels: { EMAIL: false } }]);
    expect(Object.keys(m)).toHaveLength(PREF_TYPES.length);
    expect(m.ORDER_LATE).toEqual({ IN_APP: true, EMAIL: false, PUSH: true });
    expect(m.ORDER_CREATED.PUSH).toBe(true);
  });

  it('toggles one cell without mutating the input', () => {
    const m = toMatrix([]);
    const next = toggleCell(m, 'ORDER_READY', 'PUSH');
    expect(next.ORDER_READY.PUSH).toBe(false);
    expect(m.ORDER_READY.PUSH).toBe(true);
    expect(next.ORDER_CREATED).toBe(m.ORDER_CREATED);
  });

  it('round-trips to the API shape', () => {
    const items = toItems(toggleCell(toMatrix([]), 'ACCOUNT_SECURITY', 'EMAIL'));
    expect(items).toHaveLength(PREF_TYPES.length);
    const security = items.find((i) => i.type === 'ACCOUNT_SECURITY');
    expect(Object.keys(security?.channels ?? {})).toEqual([...PREF_CHANNELS]);
    expect(security?.channels.EMAIL).toBe(false);
    expect(toMatrix(items)).toEqual(toMatrix(items));
  });
});
