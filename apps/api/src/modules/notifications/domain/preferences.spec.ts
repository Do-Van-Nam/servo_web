import { describe, expect, it } from 'vitest';
import { defaultChannelEnabled, effectivePreferences, resolveChannels } from './preferences';

describe('notification preferences', () => {
  it('has sensible defaults', () => {
    expect(defaultChannelEnabled('ORDER_CREATED', 'IN_APP')).toBe(true);
    expect(defaultChannelEnabled('ORDER_CREATED', 'EMAIL')).toBe(false);
    expect(defaultChannelEnabled('ACCOUNT_SECURITY', 'EMAIL')).toBe(true);
    expect(defaultChannelEnabled('ORDER_READY', 'PUSH')).toBe(true);
    expect(defaultChannelEnabled('RESERVATION_CREATED', 'PUSH')).toBe(false);
  });

  it('overrides win over defaults', () => {
    const prefs = effectivePreferences([
      { type: 'ORDER_CREATED', channel: 'IN_APP', enabled: false },
    ]);
    expect(prefs.find((p) => p.type === 'ORDER_CREATED')?.channels.IN_APP).toBe(false);
    expect(prefs).toHaveLength(7);
  });

  it('only pushes when the user can receive push', () => {
    const can = { canPush: true, canEmail: true };
    expect(resolveChannels('ORDER_READY', [], can)).toEqual(['IN_APP', 'PUSH']);
    expect(resolveChannels('ORDER_READY', [], { ...can, canPush: false })).toEqual(['IN_APP']);
    expect(
      resolveChannels(
        'ORDER_READY',
        [{ type: 'ORDER_READY', channel: 'EMAIL', enabled: true }],
        can,
      ),
    ).toEqual(['IN_APP', 'EMAIL', 'PUSH']);
  });
});
