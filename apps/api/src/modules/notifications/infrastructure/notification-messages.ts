import { formatMoney, type Locale, type NotificationType } from '@servo/contracts';
import { type NotificationParams } from '../domain/notification';

type Text = { title: string; body: string };

/**
 * Server-side copy for email / push (the web renders in-app text from its own messages,
 * keys `notifications.<TYPE>.title|body`, with the same params). Keep both in sync.
 */
const MESSAGES: Record<NotificationType, Record<Locale, Text>> = {
  ORDER_CREATED: {
    vi: { title: 'Đơn mới #{code}', body: '{where} — chờ bếp nhận' },
    en: { title: 'New order #{code}', body: '{where} — waiting for the kitchen' },
  },
  ORDER_READY: {
    vi: { title: 'Món đã sẵn sàng · #{code}', body: '{where} — mang ra cho khách' },
    en: { title: 'Order ready · #{code}', body: '{where} — ready to serve' },
  },
  ORDER_LATE: {
    vi: { title: 'Đơn #{code} đang trễ', body: '{where} · đã chờ {minutes} phút' },
    en: { title: 'Order #{code} is late', body: '{where} · waiting {minutes} min' },
  },
  TABLE_CALL_STAFF: {
    vi: { title: 'Bàn {table} gọi phục vụ', body: 'Khách cần hỗ trợ tại bàn' },
    en: { title: 'Table {table} needs staff', body: 'A guest is asking for help' },
  },
  TABLE_BILL_REQUESTED: {
    vi: { title: 'Bàn {table} yêu cầu thanh toán', body: 'Khách đang chờ thanh toán' },
    en: { title: 'Table {table} requested the bill', body: 'Guests are waiting to pay' },
  },
  RESERVATION_CREATED: {
    vi: { title: 'Đặt bàn mới {code}', body: '{name} · {partySize} khách · {time} {date}' },
    en: { title: 'New reservation {code}', body: '{name} · {partySize} guests · {time} {date}' },
  },
  ACCOUNT_SECURITY: {
    vi: { title: 'Bảo mật tài khoản', body: '{event}' },
    en: { title: 'Account security', body: '{event}' },
  },
};

const SECURITY_EVENTS: Record<string, Record<Locale, string>> = {
  password_changed: {
    vi: 'Mật khẩu của bạn vừa được thay đổi. Nếu không phải bạn, hãy đặt lại mật khẩu ngay.',
    en: 'Your password was just changed. If this was not you, reset your password now.',
  },
};

const MONEY_PARAMS = new Set(['total', 'amount']);

function formatParam(key: string, value: string | number, locale: Locale): string {
  if (typeof value === 'number' && MONEY_PARAMS.has(key)) return formatMoney(value, locale);
  if (key === 'event' && typeof value === 'string')
    return SECURITY_EVENTS[value]?.[locale] ?? value;
  return String(value);
}

const ONLINE_ORDER: Record<Locale, string> = { vi: 'Đơn online', en: 'Online order' };
const TABLE_LABEL: Record<Locale, string> = { vi: 'Bàn', en: 'Table' };

/** Derived `where`: "Bàn B05" for dine-in, "Đơn online" when the order has no table. */
function withWhere(params: NotificationParams, locale: Locale): NotificationParams {
  if (params.where !== undefined) return params;
  const table = params.table;
  const where = table ? `${TABLE_LABEL[locale]} ${String(table)}` : ONLINE_ORDER[locale];
  return { ...params, where };
}

const interpolate = (template: string, params: NotificationParams, locale: Locale): string =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = params[key];
    return value === undefined ? '' : formatParam(key, value, locale);
  });

export function renderNotificationText(
  type: NotificationType,
  params: NotificationParams,
  locale: Locale,
): Text {
  const template = MESSAGES[type][locale];
  const all = withWhere(params, locale);
  return {
    title: interpolate(template.title, all, locale),
    body: interpolate(template.body, all, locale),
  };
}

/** Locale-aware web path (English pages live under `/en`, D40). */
export function localizedPath(link: string | null, locale: Locale): string {
  const path = link ?? '/notifications';
  return locale === 'en' ? `/en${path === '/' ? '' : path}` : path;
}
