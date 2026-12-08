import { describe, expect, it } from 'vitest';
import { localizedPath, pageMetadata } from './metadata';

describe('pageMetadata', () => {
  it('builds locale paths', () => {
    expect(localizedPath('/', 'vi')).toBe('/');
    expect(localizedPath('/', 'en')).toBe('/en');
    expect(localizedPath('/menu', 'en')).toBe('/en/menu');
  });

  it('sets canonical and hreflang alternates', () => {
    const meta = pageMetadata({ locale: 'en', path: '/book', title: 'Book' });
    expect(meta.alternates?.canonical).toBe('/en/book');
    expect(meta.alternates?.languages).toEqual({
      vi: '/book',
      en: '/en/book',
      'x-default': '/book',
    });
    expect(meta.robots).toBeUndefined();
    expect(pageMetadata({ locale: 'vi', path: '/t/x', title: 'T', noIndex: true }).robots).toEqual({
      index: false,
      follow: false,
    });
  });
});
