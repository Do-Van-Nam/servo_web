import { render } from '@react-email/components';
import { type ReactElement } from 'react';
import { type MailMessage, type RenderedMail } from './mail.types';
import {
  GenericNotification,
  OrderConfirmation,
  Receipt,
  ReservationConfirmation,
  ResetPassword,
  StaffInvite,
  subjects,
  VerifyEmail,
} from './templates/emails';

function element(message: MailMessage): { node: ReactElement; subject: string } {
  const { locale } = message;
  switch (message.template) {
    case 'verify-email':
      return {
        node: <VerifyEmail locale={locale} {...message.props} />,
        subject: subjects['verify-email']({ locale, ...message.props }),
      };
    case 'reset-password':
      return {
        node: <ResetPassword locale={locale} {...message.props} />,
        subject: subjects['reset-password']({ locale, ...message.props }),
      };
    case 'staff-invite':
      return {
        node: <StaffInvite locale={locale} {...message.props} />,
        subject: subjects['staff-invite']({ locale, ...message.props }),
      };
    case 'order-confirmation':
      return {
        node: <OrderConfirmation locale={locale} {...message.props} />,
        subject: subjects['order-confirmation']({ locale, ...message.props }),
      };
    case 'reservation-confirmation':
      return {
        node: <ReservationConfirmation locale={locale} {...message.props} />,
        subject: subjects['reservation-confirmation']({ locale, ...message.props }),
      };
    case 'receipt':
      return {
        node: <Receipt locale={locale} {...message.props} />,
        subject: subjects.receipt({ locale, ...message.props }),
      };
    case 'notification':
      return {
        node: <GenericNotification locale={locale} {...message.props} />,
        subject: subjects.notification({ locale, ...message.props }),
      };
  }
}

/** Renders a mail job into subject + HTML + plain-text alternative. */
export async function renderMail(message: MailMessage): Promise<RenderedMail> {
  const { node, subject } = element(message);
  const [html, text] = await Promise.all([render(node), render(node, { plainText: true })]);
  return { subject, html, text };
}
