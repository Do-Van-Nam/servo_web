import { describe, expect, it } from 'vitest';
import { assignableRoles, canManage } from '../lib/roles';
import { staffFormSchema } from './staff-form';

const valid = {
  name: 'Trần Linh',
  email: 'linh@servo.local',
  phone: '0901 234 567',
  role: 'WAITER' as const,
  shift: 'MORNING' as const,
  pin: '',
};

describe('staff form schema', () => {
  it('accepts a valid member, normalises the phone and drops an empty PIN', () => {
    const out = staffFormSchema.parse(valid);
    expect(out.phone).toBe('0901234567');
    expect('pin' in out).toBe(false);
  });

  it('keeps a 4-digit PIN', () => {
    expect(staffFormSchema.parse({ ...valid, pin: '1234' })).toMatchObject({ pin: '1234' });
  });

  it.each([
    ['pin', '12a4', 'invalid_pin'],
    ['pin', '123', 'invalid_pin'],
    ['phone', '12345', 'invalid_phone'],
  ] as const)('rejects %s=%s with %s', (field, value, code) => {
    const result = staffFormSchema.safeParse({ ...valid, [field]: value });
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((i) => i.path[0] === field && i.message === code)).toBe(true);
  });

  it('rejects a short name, bad email and CUSTOMER role', () => {
    const result = staffFormSchema.safeParse({
      ...valid,
      name: 'A',
      email: 'nope',
      role: 'CUSTOMER',
    });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'role']));
  });
});

describe('staff role gating', () => {
  it('limits managers to waiter / chef', () => {
    expect(assignableRoles('MANAGER')).toEqual(['WAITER', 'CHEF']);
    expect(assignableRoles('ADMIN')).toContain('ADMIN');
    expect(assignableRoles('CHEF')).toEqual([]);
  });

  it('blocks managing peers, superiors and yourself', () => {
    const manager = { id: 'm', role: 'MANAGER' as const };
    expect(canManage(manager, { id: 'w', role: 'WAITER' })).toBe(true);
    expect(canManage(manager, { id: 'm2', role: 'MANAGER' })).toBe(false);
    expect(canManage(manager, { id: 'a', role: 'ADMIN' })).toBe(false);
    expect(canManage({ id: 'a', role: 'ADMIN' }, { id: 'a', role: 'ADMIN' })).toBe(false);
  });
});
