import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import { type Locale } from '@servo/contracts';
import { type ReactNode } from 'react';

// Email clients need inline colors: values mirror the light theme tokens of the design.
const palette = {
  bg: '#F2F2F7',
  card: '#FFFFFF',
  text: '#0A0A0A',
  muted: '#5E5E66',
  accent: '#3D4A99',
  line: '#E3E3E8',
} as const;

const footer: Record<Locale, string> = {
  vi: 'Servo · Ẩm thực Việt · Quận 1, TP. Hồ Chí Minh',
  en: 'Servo · Vietnamese kitchen · District 1, Ho Chi Minh City',
};

export function Layout(props: {
  locale: Locale;
  preview: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Html lang={props.locale}>
      <Head />
      <Preview>{props.preview}</Preview>
      <Body
        style={{
          backgroundColor: palette.bg,
          color: palette.text,
          fontFamily: '-apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif',
          margin: 0,
          padding: '24px 0',
        }}
      >
        <Container
          style={{
            backgroundColor: palette.card,
            borderRadius: 22,
            maxWidth: 520,
            padding: '32px 28px',
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.06em', margin: 0 }}>
            SERVO
          </Text>
          <Heading as="h1" style={{ fontSize: 24, fontWeight: 800, margin: '16px 0 8px' }}>
            {props.title}
          </Heading>
          {props.children}
          <Hr style={{ borderColor: palette.line, margin: '28px 0 16px' }} />
          <Text style={{ color: palette.muted, fontSize: 12, margin: 0 }}>
            {footer[props.locale]}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function Paragraph(props: { children: ReactNode }) {
  return (
    <Text style={{ fontSize: 15, lineHeight: '22px', margin: '0 0 12px' }}>{props.children}</Text>
  );
}

export function Muted(props: { children: ReactNode }) {
  return (
    <Text style={{ color: palette.muted, fontSize: 13, lineHeight: '20px', margin: '0 0 8px' }}>
      {props.children}
    </Text>
  );
}

export function Cta(props: { href: string; label: string }) {
  return (
    <Section style={{ margin: '20px 0' }}>
      <Button
        href={props.href}
        style={{
          backgroundColor: palette.text,
          borderRadius: 999,
          color: '#FFFFFF',
          fontSize: 15,
          fontWeight: 700,
          padding: '12px 22px',
        }}
      >
        {props.label}
      </Button>
    </Section>
  );
}

export function Row(props: { label: string; value: string; strong?: boolean }) {
  const weight = props.strong ? 800 : 400;
  return (
    <table width="100%" style={{ borderCollapse: 'collapse' }}>
      <tbody>
        <tr>
          <td style={{ fontSize: 14, fontWeight: weight, padding: '4px 0' }}>{props.label}</td>
          <td style={{ fontSize: 14, fontWeight: weight, padding: '4px 0', textAlign: 'right' }}>
            {props.value}
          </td>
        </tr>
      </tbody>
    </table>
  );
}
