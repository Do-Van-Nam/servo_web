import globals from 'globals';
import nextPlugin from '@next/eslint-plugin-next';
import reactHooks from 'eslint-plugin-react-hooks';
import boundaries from 'eslint-plugin-boundaries';
import { base } from './base.js';

/**
 * Feature-first architecture enforced with eslint-plugin-boundaries:
 * app        → features (public index only), components, core, lib, styles
 * features   → own files, components, core, lib (never another feature's internals)
 * components → components, lib (UI never calls the API directly)
 * core       → core, lib
 */
export const next = [
  ...base,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { '@next/next': nextPlugin, 'react-hooks': reactHooks, boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app/**', mode: 'full' },
        { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
        { type: 'components', pattern: 'src/components/**', mode: 'full' },
        { type: 'core', pattern: 'src/core/**', mode: 'full' },
        { type: 'lib', pattern: 'src/lib/**', mode: 'full' },
        { type: 'styles', pattern: 'src/styles/**', mode: 'full' },
        { type: 'i18n', pattern: 'src/i18n/**', mode: 'full' },
        { type: 'root', pattern: 'src/*.ts', mode: 'full' },
      ],
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            {
              from: 'app',
              allow: ['feature', 'components', 'core', 'lib', 'styles', 'i18n', 'app'],
            },
            {
              from: 'feature',
              allow: [
                'components',
                'core',
                'lib',
                'i18n',
                ['feature', { feature: '${from.feature}' }],
              ],
            },
            { from: 'components', allow: ['components', 'lib', 'i18n'] },
            { from: 'core', allow: ['core', 'lib', 'i18n'] },
            { from: 'lib', allow: ['lib'] },
            { from: 'i18n', allow: ['i18n', 'lib'] },
            { from: 'root', allow: ['core', 'lib', 'i18n'] },
          ],
        },
      ],
      'boundaries/entry-point': [
        'error',
        {
          default: 'allow',
          rules: [
            {
              target: ['feature'],
              disallow: ['**'],
              allow: ['index.ts', 'index.tsx', 'server.ts'],
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/*'],
    rules: {
      'boundaries/entry-point': [
        'error',
        {
          default: 'allow',
          rules: [
            {
              target: ['feature'],
              disallow: ['**'],
              allow: ['index.ts', 'index.tsx', 'server.ts'],
            },
          ],
        },
      ],
    },
  },
];

export default next;
