import { describe, expect, it } from 'vitest';
import { decodeAccessToken, requiredRoles, stripLocale } from './route-access';
import { safeNextPath } from './safe-redirect';

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (payload: object) => `${b64({ alg: 'HS256' })}.${b64(payload)}.sig`;

describe('stripLocale', () => {
  it('handles default and prefixed locales', () => {
    expect(stripLocale('/admin')).toEqual({ locale: 'vi', path: '/admin' });
    expect(stripLocale('/en/admin/menu')).toEqual({ locale: 'en', path: '/admin/menu' });
    expect(stripLocale('/en')).toEqual({ locale: 'en', path: '/' });
    expect(stripLocale('/')).toEqual({ locale: 'vi', path: '/' });
  });
});

describe('requiredRoles', () => {
  it('maps paths to role requirements', () => {
    expect(requiredRoles('/menu')).toBeNull();
    expect(requiredRoles('/administrator')).toBeNull();
    expect(requiredRoles('/account')).toEqual([]);
    expect(requiredRoles('/admin')).toEqual(['MANAGER', 'ADMIN']);
    expect(requiredRoles('/admin/kitchen')).toEqual(['CHEF', 'MANAGER', 'ADMIN']);
  });
});

describe('decodeAccessToken', () => {
  it('returns claims of a valid unexpired token', () => {
    expect(decodeAccessToken(jwt({ role: 'CHEF', exp: 200 }), 100)).toEqual({
      role: 'CHEF',
      exp: 200,
    });
  });
  it('rejects expired, malformed or unknown-role tokens', () => {
    expect(decodeAccessToken(jwt({ role: 'CHEF', exp: 50 }), 100)).toBeNull();
    expect(decodeAccessToken(jwt({ role: 'ROOT', exp: 200 }), 100)).toBeNull();
    expect(decodeAccessToken('not-a-jwt', 100)).toBeNull();
    expect(decodeAccessToken(undefined)).toBeNull();
  });
});

describe('safeNextPath', () => {
  it('only allows same-origin relative paths', () => {
    expect(safeNextPath('/admin?x=1')).toBe('/admin?x=1');
    expect(safeNextPath('//evil.com')).toBe('/');
    expect(safeNextPath('/\\evil.com')).toBe('/');
    expect(safeNextPath('https://evil.com', '/home')).toBe('/home');
    expect(safeNextPath(null)).toBe('/');
  });
});
