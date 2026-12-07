import { describe, expect, it } from 'vitest';
import { localizedPath, renderNotificationText } from './notification-messages';

describe('renderNotificationText', () => {
  it('interpolates params in the reader language', () => {
    expect(renderNotificationText('ORDER_READY', { code: '1045', table: 'B05' }, 'vi')).toEqual({
      title: 'Món đã sẵn sàng · #1045',
      body: 'Bàn B05 — mang ra cho khách',
    });
    expect(renderNotificationText('ORDER_CREATED', { code: 'W1048', table: '' }, 'en').body).toBe(
      'Online order — waiting for the kitchen',
    );
    expect(renderNotificationText('TABLE_BILL_REQUESTED', { table: 'B03' }, 'en').title).toBe(
      'Table B03 requested the bill',
    );
  });

  it('expands security events', () => {
    expect(
      renderNotificationText('ACCOUNT_SECURITY', { event: 'password_changed' }, 'en').body,
    ).toContain('password was just changed');
  });

  it('prefixes English links', () => {
    expect(localizedPath('/admin/kitchen', 'en')).toBe('/en/admin/kitchen');
    expect(localizedPath(null, 'vi')).toBe('/notifications');
  });
});
