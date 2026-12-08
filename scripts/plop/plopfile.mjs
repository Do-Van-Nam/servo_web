/**
 * `pnpm gen:feature <name>` — scaffolds a feature end-to-end:
 *   contracts (zod) → Prisma model → API module (domain / application / infrastructure /
 *   presentation + unit test) → web feature (api hooks wrapper, list component, index).
 * Then: `pnpm --filter @servo/contracts build && pnpm db:migrate && pnpm gen:api`.
 * See docs/ADD_FEATURE.md.
 */
const API = 'apps/api/src/modules/{{kebabCase name}}';
const WEB = 'apps/web/src/features/{{kebabCase name}}';
const T = 'templates';

/** @param {import('plop').NodePlopAPI} plop */
export default function (plop) {
  plop.setGenerator('feature', {
    description:
      'Feature end-to-end: contracts + Prisma model + Nest module (4 layers) + web feature + tests',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'Feature name (singular, e.g. "supplier"):',
        validate: (v) =>
          /^[a-z][a-zA-Z0-9-]*$/.test(v) || 'Use a singular name in camelCase or kebab-case',
      },
      {
        type: 'confirm',
        name: 'web',
        message: 'Also scaffold the web feature?',
        default: true,
      },
    ],
    actions: (answers) => {
      const actions = [
        // contracts
        {
          type: 'add',
          path: '../../packages/contracts/src/{{kebabCase name}}.ts',
          templateFile: `${T}/contracts.ts.hbs`,
        },
        {
          type: 'append',
          path: '../../packages/contracts/src/index.ts',
          template: "export * from './{{kebabCase name}}';",
        },
        // prisma
        {
          type: 'append',
          path: '../../apps/api/prisma/schema.prisma',
          templateFile: `${T}/prisma-model.hbs`,
        },
        // api
        {
          type: 'add',
          path: `../../${API}/domain/{{kebabCase name}}.ts`,
          templateFile: `${T}/api/domain.ts.hbs`,
        },
        {
          type: 'add',
          path: `../../${API}/application/{{kebabCase name}}.port.ts`,
          templateFile: `${T}/api/port.ts.hbs`,
        },
        {
          type: 'add',
          path: `../../${API}/application/{{kebabCase name}}.service.ts`,
          templateFile: `${T}/api/service.ts.hbs`,
        },
        {
          type: 'add',
          path: `../../${API}/application/{{kebabCase name}}.service.spec.ts`,
          templateFile: `${T}/api/service.spec.ts.hbs`,
        },
        {
          type: 'add',
          path: `../../${API}/infrastructure/prisma-{{kebabCase name}}.repository.ts`,
          templateFile: `${T}/api/repository.ts.hbs`,
        },
        {
          type: 'add',
          path: `../../${API}/presentation/{{kebabCase name}}.controller.ts`,
          templateFile: `${T}/api/controller.ts.hbs`,
        },
        {
          type: 'add',
          path: `../../${API}/{{kebabCase name}}.module.ts`,
          templateFile: `${T}/api/module.ts.hbs`,
        },
        {
          type: 'modify',
          path: '../../apps/api/src/modules/feature-modules.ts',
          pattern: /(\n\/\*\*)/,
          template:
            "\nimport { {{pascalCase name}}Module } from './{{kebabCase name}}/{{kebabCase name}}.module';$1",
        },
        {
          type: 'modify',
          path: '../../apps/api/src/modules/feature-modules.ts',
          pattern: /(\n\];)/,
          template: '\n  {{pascalCase name}}Module,$1',
        },
      ];
      if (answers?.web) {
        actions.push(
          {
            type: 'add',
            path: `../../${WEB}/api/queries.ts`,
            templateFile: `${T}/web/queries.ts.hbs`,
          },
          {
            type: 'add',
            path: `../../${WEB}/components/{{kebabCase name}}-list.tsx`,
            templateFile: `${T}/web/list.tsx.hbs`,
          },
          {
            type: 'add',
            path: `../../${WEB}/components/{{kebabCase name}}-list.test.tsx`,
            templateFile: `${T}/web/list.test.tsx.hbs`,
          },
          { type: 'add', path: `../../${WEB}/index.ts`, templateFile: `${T}/web/index.ts.hbs` },
        );
      }
      actions.push(() =>
        [
          '',
          'Next steps:',
          '  1. pnpm --filter @servo/contracts build',
          '  2. pnpm db:migrate            (name the migration after the feature)',
          '  3. pnpm gen:api               (regenerates openapi.json + api-client hooks)',
          '  4. add i18n keys in apps/web/messages/{vi,en}.json and a route under apps/web/src/app/[locale]',
          '  5. pnpm typecheck && pnpm lint && pnpm test',
        ].join('\n'),
      );
      return actions;
    },
  });
}
