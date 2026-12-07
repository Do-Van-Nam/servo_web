/**
 * Servo design tokens — single source of truth for colours, type, radius, spacing, motion.
 * Values come from `THEMES` + inline styles in `design/Servo Web.dc.html` (see docs/DESIGN_ANALYSIS.md §4).
 *
 * Naming: semantic keys (kebab-case) become CSS variables `--sv-color-<key>` and Tailwind
 * utilities `bg-<key>`, `text-<key>`, `border-<key>` (see `scripts/build-css.mjs`).
 */

/** Raw palette: every literal colour used by the design, named once. */
export const palette = {
  black: '#000000',
  white: '#FFFFFF',
  ink: '#0A0A0A',
  gray950: '#08080A',
  gray900: '#0E0E10',
  gray850: '#1C1C1E',
  gray800: '#2C2C2E',
  gray750: '#3A3A3C',
  gray500: '#7C7C82',
  gray450: '#8A8A92',
  gray400: '#98989F',
  gray600: '#5E5E66',
  gray300: '#D1D1D6',
  gray250: '#D9D9DE',
  gray200: '#E3E3E8',
  gray150: '#E8E8ED',
  gray100: '#EDEDF1',
  gray50: '#F2F2F7',
  indigo950: '#232A5C',
  indigo700: '#3D4A99',
  indigo600: '#4A58B5',
  indigo400: '#8FA3F3',
  indigo300: '#B3C0FF',
  indigo200: '#C9CFF3',
  indigo100: '#DCE1FA',
  indigo50: '#E4E8FB',
  green500: '#34C759',
  green700: '#1F8A3B',
  green950: '#08240F',
  green900: '#12301D',
  green100: '#DDF3E3',
  orange500: '#FF9F0A',
  orange700: '#A85F00',
  orange950: '#2A1E05',
  orange900: '#33240A',
  orange100: '#FCEBD2',
  red500: '#FF6259',
  red700: '#C9302A',
  red900: '#3A2020',
  red100: '#FBE1DF',
  pink500: '#FF4D8D',
  pink700: '#B8245C',
  pink900: '#331222',
  pink100: '#FADDE8',
  gold700: '#8A6D00',
  nearBlack: '#1A1A1A',
} as const;

const p = palette;

/** Colours that are identical in both themes (the design hardcodes them as hex). */
const shared = {
  accent: p.indigo700,
  'accent-strong': p.indigo600,
  'accent-light': p.indigo400,
  'accent-muted-fg': p.indigo200,
  'on-accent': p.white,
  'accent-badge': 'rgba(255, 255, 255, 0.18)',
  'success-solid': p.green500,
  'on-success': p.green950,
  'warning-solid': p.orange500,
  'on-warning': p.orange950,
  'danger-solid': p.red500,
  'on-danger': p.nearBlack,
  note: p.gold700,
  'on-note': p.white,
  overlay: 'rgba(0, 0, 0, 0.6)',
  'table-free': p.green500,
  'table-serving': p.orange500,
  'table-billing': p.pink500,
  'on-accent-light': p.black,
} as const;

export const colorsDark = {
  app: p.black,
  'app-subtle': p.gray950,
  sidebar: p.gray900,
  'surface-1': p.gray850,
  'surface-2': p.gray800,
  'surface-3': p.gray750,
  subtle: p.gray850,
  strong: p.gray800,
  primary: p.white,
  secondary: p.gray400,
  tertiary: p.gray500,
  inverse: p.white,
  'on-inverse': p.black,
  'accent-soft': p.indigo950,
  'accent-text': p.indigo300,
  success: p.green500,
  'success-soft': p.green900,
  warning: p.orange500,
  'warning-soft': p.orange900,
  danger: p.red500,
  'danger-soft': p.red900,
  pink: p.pink500,
  'pink-soft': p.pink900,
  ...shared,
} as const;

export type ColorToken = keyof typeof colorsDark;

export const colorsLight: Record<ColorToken, string> = {
  app: p.gray50,
  'app-subtle': p.gray150,
  sidebar: p.white,
  'surface-1': p.white,
  'surface-2': p.gray100,
  'surface-3': p.gray250,
  subtle: p.gray200,
  strong: p.gray300,
  primary: p.ink,
  secondary: p.gray600,
  tertiary: p.gray450,
  inverse: p.ink,
  'on-inverse': p.white,
  'accent-soft': p.indigo50,
  'accent-text': p.indigo700,
  success: p.green700,
  'success-soft': p.green100,
  warning: p.orange700,
  'warning-soft': p.orange100,
  danger: p.red700,
  'danger-soft': p.red100,
  pink: p.pink700,
  'pink-soft': p.pink100,
  ...shared,
};

export interface ThemeTokens {
  colorScheme: 'dark' | 'light';
  color: Record<ColorToken, string>;
  gradient: { hero: string; 'hero-auth': string };
  shadow: { float: string; pulse: string };
}

export const themes: { dark: ThemeTokens; light: ThemeTokens } = {
  dark: {
    colorScheme: 'dark',
    color: colorsDark,
    gradient: {
      hero: `radial-gradient(120% 90% at 80% 0%, ${p.indigo950} 0%, ${p.black} 65%)`,
      'hero-auth': `radial-gradient(120% 80% at 50% 0%, ${p.indigo950} 0%, ${p.black} 70%)`,
    },
    shadow: {
      float: '0 24px 60px rgba(0, 0, 0, 0.6)',
      pulse: '0 0 0 8px rgba(52, 199, 89, 0)',
    },
  },
  light: {
    colorScheme: 'light',
    color: colorsLight,
    gradient: {
      hero: `radial-gradient(120% 90% at 80% 0%, ${p.indigo100} 0%, ${p.gray50} 65%)`,
      'hero-auth': `radial-gradient(120% 80% at 50% 0%, ${p.indigo100} 0%, ${p.gray50} 70%)`,
    },
    shadow: {
      float: '0 20px 50px rgba(20, 20, 40, 0.14)',
      pulse: '0 0 0 8px rgba(31, 138, 59, 0)',
    },
  },
};

export type ThemeName = keyof typeof themes;

export const fontFamily = {
  sans: '-apple-system, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif',
} as const;

export interface FontSizeToken {
  size: string;
  lineHeight: string;
  letterSpacing?: string;
  fontWeight?: number;
}

/** Type scale (`text-<name>` utilities). Weights not baked in are set per use (600/700/800). */
export const fontSize: Record<string, FontSizeToken> = {
  display: {
    size: 'clamp(38px, 5.6vw, 64px)',
    lineHeight: '1.02',
    letterSpacing: '-0.03em',
    fontWeight: 800,
  },
  h1: { size: '40px', lineHeight: '1.1', letterSpacing: '-0.03em', fontWeight: 800 },
  h2: { size: '32px', lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: 800 },
  h3: { size: '28px', lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: 800 },
  h4: { size: '26px', lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: 800 },
  title: { size: '24px', lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: 800 },
  sheet: { size: '22px', lineHeight: '1.2' },
  section: { size: '20px', lineHeight: '1.25' },
  'body-lg': { size: '18px', lineHeight: '1.5' },
  'body-md': { size: '17px', lineHeight: '1.35' },
  body: { size: '16px', lineHeight: '1.5' },
  'body-sm': { size: '15px', lineHeight: '1.45' },
  ui: { size: '14px', lineHeight: '1.4' },
  label: { size: '13px', lineHeight: '1.4' },
  caption: { size: '12px', lineHeight: '1.35' },
  micro: { size: '11px', lineHeight: '1.3' },
};

export const letterSpacing = {
  snug: '-0.01em',
  tight: '-0.02em',
  tighter: '-0.03em',
  label: '0.06em',
} as const;

/** Corner radius (`rounded-<name>`). */
export const radius = {
  pill: '999px',
  sheet: '28px',
  card: '22px',
  panel: '20px',
  row: '18px',
  field: '16px',
  tile: '14px',
  thumb: '12px',
  sm: '8px',
  xs: '6px',
  '2xs': '4px',
  '3xs': '3px',
} as const;

/**
 * Spacing values used by the design (px). Tailwind's `--spacing` base is 4px, so every value is
 * reachable as `p-<px/4>` (e.g. 15px → `p-3.75`, 18px → `p-4.5`).
 */
export const spacingUnitPx = 4;
export const spacing = [
  2, 3, 4, 6, 8, 10, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28, 32, 36, 40, 48, 56, 64,
] as const;

/** Breakpoints (`wide:` = admin sidebar ↔ horizontal nav). Tailwind's defaults stay available. */
export const breakpoints = { wide: '900px' } as const;

/** Max content widths (`max-w-<name>`). */
export const containers = {
  qr: '440px',
  'hero-text': '460px',
  modal: '500px',
  form: '520px',
  band: '560px',
  track: '880px',
  site: '1200px',
  admin: '1320px',
} as const;

export const motion = {
  duration: {
    theme: '250ms',
    enter: '280ms',
    sheet: '300ms',
    pop: '300ms',
    toast: '320ms',
    bar: '400ms',
    pulse: '1800ms',
  },
  easing: {
    standard: 'ease',
    spring: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  },
  keyframes: {
    swIn: {
      from: { opacity: '0', transform: 'translateY(10px)' },
      to: { opacity: '1', transform: 'none' },
    },
    swSheet: {
      from: { transform: 'translateY(100%)' },
      to: { transform: 'none' },
    },
    swPop: {
      from: { opacity: '0', transform: 'translateY(12px) scale(0.97)' },
      to: { opacity: '1', transform: 'none' },
    },
    swPulse: {
      '0%': {
        'box-shadow': '0 0 0 0 color-mix(in srgb, var(--sv-color-success) 55%, transparent)',
      },
      '70%': { 'box-shadow': 'var(--sv-shadow-pulse)' },
      '100%': { 'box-shadow': 'var(--sv-shadow-pulse)' },
    },
    swSpin: {
      to: { transform: 'rotate(360deg)' },
    },
    swSkeleton: {
      '0%, 100%': { opacity: '1' },
      '50%': { opacity: '0.45' },
    },
  },
} as const;

/** `animate-<name>` utilities. */
export const animations = {
  'sw-in': `swIn ${motion.duration.enter} ${motion.easing.standard}`,
  'sw-sheet': `swSheet ${motion.duration.sheet} ${motion.easing.spring}`,
  'sw-pop': `swPop ${motion.duration.pop} ${motion.easing.spring}`,
  'sw-toast': `swPop ${motion.duration.toast} ${motion.easing.spring}`,
  'sw-pulse': `swPulse ${motion.duration.pulse} ${motion.easing.standard} infinite`,
  'sw-spin': 'swSpin 800ms linear infinite',
  'sw-skeleton': 'swSkeleton 1.6s ease-in-out infinite',
} as const;
