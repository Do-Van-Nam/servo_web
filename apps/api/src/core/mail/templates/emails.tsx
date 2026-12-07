import { formatMoney, type Locale } from '@servo/contracts';
import { type MailTemplateProps, type MoneyLine } from '../mail.types';
import { Cta, Layout, Muted, Paragraph, Row } from './layout';

type Props<K extends keyof MailTemplateProps> = MailTemplateProps[K] & { locale: Locale };

const t = (locale: Locale, vi: string, en: string): string => (locale === 'vi' ? vi : en);

function Lines(props: { locale: Locale; lines: MoneyLine[] }) {
  return (
    <>
      {props.lines.map((line, i) => (
        <Row
          key={`${line.name}-${i}`}
          label={`${line.qty} × ${line.name}`}
          value={formatMoney(line.total, props.locale)}
        />
      ))}
    </>
  );
}

export const subjects: { [K in keyof MailTemplateProps]: (p: Props<K>) => string } = {
  'verify-email': (p) => t(p.locale, 'Xác nhận email của bạn', 'Confirm your email'),
  'reset-password': (p) => t(p.locale, 'Đặt lại mật khẩu Servo', 'Reset your Servo password'),
  'staff-invite': (p) => t(p.locale, 'Lời mời tham gia Servo', 'You are invited to Servo'),
  'order-confirmation': (p) => t(p.locale, `Đã nhận đơn ${p.code}`, `Order ${p.code} received`),
  'reservation-confirmation': (p) =>
    t(p.locale, `Đã đặt bàn · ${p.code}`, `Table booked · ${p.code}`),
  receipt: (p) => t(p.locale, `Biên nhận ${p.code}`, `Receipt ${p.code}`),
  notification: (p) => p.title,
};

export function VerifyEmail(p: Props<'verify-email'>) {
  const title = t(p.locale, 'Xác nhận email', 'Confirm your email');
  return (
    <Layout locale={p.locale} preview={title} title={title}>
      <Paragraph>{t(p.locale, `Chào ${p.name},`, `Hi ${p.name},`)}</Paragraph>
      <Paragraph>
        {t(
          p.locale,
          'Bấm nút bên dưới để xác nhận địa chỉ email và kích hoạt tài khoản Servo.',
          'Click the button below to confirm your email and activate your Servo account.',
        )}
      </Paragraph>
      <Cta href={p.url} label={t(p.locale, 'Xác nhận email', 'Confirm email')} />
      <Muted>{t(p.locale, 'Liên kết hết hạn sau 48 giờ.', 'This link expires in 48 hours.')}</Muted>
    </Layout>
  );
}

export function ResetPassword(p: Props<'reset-password'>) {
  const title = t(p.locale, 'Đặt lại mật khẩu', 'Reset your password');
  return (
    <Layout locale={p.locale} preview={title} title={title}>
      <Paragraph>{t(p.locale, `Chào ${p.name},`, `Hi ${p.name},`)}</Paragraph>
      <Paragraph>
        {t(
          p.locale,
          'Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.',
          'We received a request to reset the password of your account.',
        )}
      </Paragraph>
      <Cta href={p.url} label={t(p.locale, 'Đặt mật khẩu mới', 'Choose a new password')} />
      <Muted>
        {t(
          p.locale,
          'Liên kết hết hạn sau 1 giờ. Nếu không phải bạn, hãy bỏ qua email này.',
          'This link expires in 1 hour. If this was not you, ignore this email.',
        )}
      </Muted>
    </Layout>
  );
}

export function StaffInvite(p: Props<'staff-invite'>) {
  const title = t(p.locale, 'Chào mừng đến với Servo', 'Welcome to Servo');
  return (
    <Layout locale={p.locale} preview={title} title={title}>
      <Paragraph>{t(p.locale, `Chào ${p.name},`, `Hi ${p.name},`)}</Paragraph>
      <Paragraph>
        {t(
          p.locale,
          `Bạn được thêm vào hệ thống nhà hàng với vai trò ${p.role}. Hãy đặt mật khẩu để đăng nhập.`,
          `You were added to the restaurant system as ${p.role}. Set a password to sign in.`,
        )}
      </Paragraph>
      <Cta href={p.url} label={t(p.locale, 'Đặt mật khẩu', 'Set password')} />
      <Muted>{t(p.locale, 'Liên kết hết hạn sau 7 ngày.', 'This link expires in 7 days.')}</Muted>
    </Layout>
  );
}

export function OrderConfirmation(p: Props<'order-confirmation'>) {
  const title = t(p.locale, `Đơn ${p.code} đã được nhận`, `Order ${p.code} received`);
  return (
    <Layout locale={p.locale} preview={title} title={title}>
      <Paragraph>
        {t(
          p.locale,
          `Cảm ơn ${p.name}! Bếp đã nhận đơn của bạn.`,
          `Thanks ${p.name}! The kitchen has your order.`,
        )}
      </Paragraph>
      <Lines locale={p.locale} lines={p.lines} />
      <Row label={t(p.locale, 'Tạm tính', 'Subtotal')} value={formatMoney(p.subtotal, p.locale)} />
      {p.deliveryFee > 0 ? (
        <Row
          label={t(p.locale, 'Phí giao hàng', 'Delivery fee')}
          value={formatMoney(p.deliveryFee, p.locale)}
        />
      ) : null}
      <Row label="VAT" value={formatMoney(p.vat, p.locale)} />
      <Row
        label={t(p.locale, 'Tổng cộng', 'Total')}
        value={formatMoney(p.total, p.locale)}
        strong
      />
      <Cta href={p.trackUrl} label={t(p.locale, 'Theo dõi đơn', 'Track order')} />
    </Layout>
  );
}

export function ReservationConfirmation(p: Props<'reservation-confirmation'>) {
  const title = t(p.locale, 'Đã đặt bàn', 'Table booked');
  return (
    <Layout locale={p.locale} preview={`${title} · ${p.code}`} title={title}>
      <Paragraph>
        {t(p.locale, `Cảm ơn ${p.name}, hẹn gặp bạn!`, `Thank you ${p.name}, see you soon!`)}
      </Paragraph>
      <Row label={t(p.locale, 'Mã đặt bàn', 'Booking code')} value={p.code} strong />
      <Row label={t(p.locale, 'Ngày', 'Date')} value={p.date} />
      <Row label={t(p.locale, 'Giờ', 'Time')} value={p.time} />
      <Row label={t(p.locale, 'Số khách', 'Guests')} value={String(p.partySize)} />
      <Row label={t(p.locale, 'Khu vực', 'Seating')} value={p.zone} />
      <Muted>
        {t(
          p.locale,
          'Nhà hàng giữ bàn 15 phút sau giờ hẹn.',
          'We hold the table for 15 minutes after the booked time.',
        )}
      </Muted>
    </Layout>
  );
}

export function Receipt(p: Props<'receipt'>) {
  const title = t(p.locale, `Biên nhận ${p.code}`, `Receipt ${p.code}`);
  return (
    <Layout locale={p.locale} preview={title} title={title}>
      <Muted>
        {[p.tableName, p.paidAt, p.method].filter((v): v is string => Boolean(v)).join(' · ')}
      </Muted>
      <Lines locale={p.locale} lines={p.lines} />
      <Row label={t(p.locale, 'Tạm tính', 'Subtotal')} value={formatMoney(p.subtotal, p.locale)} />
      <Row label="VAT" value={formatMoney(p.vat, p.locale)} />
      <Row
        label={t(p.locale, 'Tổng cộng', 'Total')}
        value={formatMoney(p.total, p.locale)}
        strong
      />
      <Paragraph>{t(p.locale, 'Cảm ơn quý khách!', 'Thank you for dining with us!')}</Paragraph>
    </Layout>
  );
}

export function GenericNotification(p: Props<'notification'>) {
  return (
    <Layout locale={p.locale} preview={p.body} title={p.title}>
      <Paragraph>{p.body}</Paragraph>
      {p.url ? <Cta href={p.url} label={t(p.locale, 'Xem chi tiết', 'View details')} /> : null}
    </Layout>
  );
}
