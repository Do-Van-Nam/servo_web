import { describe, expect, it } from 'vitest';
import { buildTokensCss } from '../css';
import { contrastRatio } from '../contrast';
import { themes, type ColorToken } from '../tokens';

const AA = 4.5;
const textTokens: ColorToken[] = ['primary', 'secondary'];
const backgrounds: ColorToken[] = ['app', 'app-subtle', 'surface-1', 'surface-2'];

describe('themes', () => {
  it('define exactly the same keys', () => {
    for (const group of ['color', 'gradient', 'shadow'] as const) {
      expect(Object.keys(themes.light[group]).sort()).toEqual(
        Object.keys(themes.dark[group]).sort(),
      );
    }
  });

  for (const name of ['dark', 'light'] as const) {
    describe(`${name} contrast (WCAG AA)`, () => {
      const c = themes[name].color;
      for (const fg of textTokens) {
        for (const bg of backgrounds) {
          it(`${fg} on ${bg} ≥ ${AA}`, () => {
            expect(contrastRatio(c[fg], c[bg])).toBeGreaterThanOrEqual(AA);
          });
        }
      }
      it('on-accent text on accent ≥ 4.5', () => {
        expect(contrastRatio(c['on-accent'], c.accent)).toBeGreaterThanOrEqual(AA);
      });
      it('on-inverse text on inverse ≥ 4.5', () => {
        expect(contrastRatio(c['on-inverse'], c.inverse)).toBeGreaterThanOrEqual(AA);
      });
    });
  }

  /**
   * Pairs from the design that do NOT reach 4.5:1. They are kept as designed (fidelity) and
   * reported in docs/DECISIONS.md; this test pins them so any palette change re-evaluates them.
   */
  it('documents design pairs below AA', () => {
    const below = (theme: 'dark' | 'light', fg: ColorToken, bg: ColorToken) =>
      contrastRatio(themes[theme].color[fg], themes[theme].color[bg]) < AA;
    expect(below('dark', 'tertiary', 'surface-2')).toBe(true); // placeholder text in inputs
    expect(below('light', 'tertiary', 'surface-2')).toBe(true);
    expect(below('dark', 'secondary', 'surface-3')).toBe(true); // disabled button label
    expect(below('light', 'success', 'success-soft')).toBe(true); // status chips 12–13px bold
    expect(below('light', 'warning', 'warning-soft')).toBe(true);
    expect(below('light', 'danger', 'danger-soft')).toBe(true);
  });
});

describe('buildTokensCss', () => {
  const css = buildTokensCss();

  it('emits dark as default and a light override', () => {
    expect(css).toContain(":root,\n[data-theme='dark'] {");
    expect(css).toContain("[data-theme='light'] {");
    expect(css).toContain('--sv-color-app: #000000;');
    expect(css).toContain('--sv-color-app: #F2F2F7;');
  });

  it('maps every colour to a Tailwind theme variable', () => {
    for (const key of Object.keys(themes.dark.color)) {
      expect(css).toContain(`--color-${key}: var(--sv-color-${key});`);
    }
  });

  it('defines type scale, radius, shadows and animations', () => {
    expect(css).toContain('--text-label: 13px;');
    expect(css).toContain('--radius-card: 22px;');
    expect(css).toContain('--shadow-float: var(--sv-shadow-float);');
    expect(css).toContain('--animate-sw-in: swIn 280ms ease;');
    for (const kf of ['swIn', 'swSheet', 'swPop', 'swPulse']) {
      expect(css).toContain(`@keyframes ${kf} {`);
    }
  });
});
