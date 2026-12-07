import globals from 'globals';
import nextPlugin from '@next/eslint-plugin-next';
import reactHooks from 'eslint-plugin-react-hooks';
import boundaries from 'eslint-plugin-boundaries';
import { base } from './base.js';

const ENTRY_FILES = ['index.ts', 'index.tsx', 'server.ts'];

/** Selector helper for the eslint-plugin-boundaries v7 `dependencies` rule. */
const to = (...types) => ({ to: { element: { types } } });

/**
 * Feature-first architecture enforced with eslint-plugin-boundaries v7 (`boundaries/dependencies`):
 * app        → features (public entry files only), components, core, lib, styles, i18n
 * features   → own files, components, core, lib, i18n (never another feature)
 * components → components, lib, i18n (UI never calls the API: no core, no api-client)
 * core       → core, lib, i18n
 * root files (proxy.ts, instrumentation*.ts, sentry configs) → core, lib, i18n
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
        { type: 'app', pattern: 'src/app', mode: 'folder' },
        { type: 'feature', pattern: 'src/features/*', mode: 'folder', capture: ['feature'] },
        { type: 'components', pattern: 'src/components', mode: 'folder' },
        { type: 'core', pattern: 'src/core', mode: 'folder' },
        { type: 'lib', pattern: 'src/lib', mode: 'folder' },
        { type: 'styles', pattern: 'src/styles', mode: 'folder' },
        { type: 'i18n', pattern: 'src/i18n', mode: 'folder' },
        { type: 'root', pattern: 'src/*.{ts,tsx}', mode: 'file' },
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
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { types: 'app' } },
              allow: [
                to('app', 'components', 'core', 'lib', 'styles', 'i18n'),
                { to: { element: { types: 'feature', fileInternalPath: ENTRY_FILES } } },
              ],
            },
            {
              from: { element: { types: 'feature' } },
              allow: [
                to('components', 'core', 'lib', 'i18n'),
                {
                  to: {
                    element: {
                      types: 'feature',
                      captured: { feature: '{{ from.element.captured.feature }}' },
                    },
                  },
                },
              ],
            },
            {
              from: { element: { types: 'components' } },
              allow: [to('components', 'lib', 'i18n')],
            },
            { from: { element: { types: 'core' } }, allow: [to('core', 'lib', 'i18n')] },
            { from: { element: { types: 'lib' } }, allow: [to('lib')] },
            { from: { element: { types: 'i18n' } }, allow: [to('i18n', 'lib')] },
            { from: { element: { types: 'styles' } }, allow: [to('styles')] },
            { from: { element: { types: 'root' } }, allow: [to('core', 'lib', 'i18n')] },
          ],
        },
      ],
    },
  },
  {
    // UI components render data passed in; they never talk to the API.
    files: ['src/components/**/*'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@servo/api-client', '@servo/api-client/*'],
              message: 'UI components must not call the API; pass data/callbacks via props.',
            },
          ],
        },
      ],
    },
  },
];

export default next;
