import { type Locale } from '@servo/contracts';

export interface MoneyLine {
  name: string;
  qty: number;
  total: number;
}

export interface MailTemplateProps {
  'verify-email': { name: string; url: string };
  'reset-password': { name: string; url: string };
  'staff-invite': { name: string; role: string; url: string };
  'order-confirmation': {
    name: string;
    code: string;
    trackUrl: string;
    lines: MoneyLine[];
    subtotal: number;
    deliveryFee: number;
    vat: number;
    total: number;
  };
  'reservation-confirmation': {
    name: string;
    code: string;
    date: string;
    time: string;
    partySize: number;
    zone: string;
  };
  receipt: {
    code: string;
    tableName: string | null;
    method: string;
    paidAt: string;
    lines: MoneyLine[];
    subtotal: number;
    vat: number;
    total: number;
  };
  notification: { title: string; body: string; url: string | null };
}

export type MailTemplate = keyof MailTemplateProps;

/** Serializable mail job (`mail` queue). */
export type MailMessage = {
  [K in MailTemplate]: { template: K; to: string; locale: Locale; props: MailTemplateProps[K] };
}[MailTemplate];

export interface RenderedMail {
  subject: string;
  html: string;
  text: string;
}
