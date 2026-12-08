#!/usr/bin/env node
/**
 * Re-brand this template for a new project.
 *
 *   pnpm rename -- --name "Bistro" --scope @bistro [--accent "#2F6FED"] [--dry-run]
 *
 * - package scope `@servo/*`   → `<scope>/*` (package.json, imports, configs, docs)
 * - display name  `Servo`      → `<name>` (i18n messages, metadata, emails, docs)
 * - slug          `servo`      → `<slug>` (root package name, compose project, db/bucket names)
 * - optional accent colour in packages/design-tokens (brand token `accent.solid`)
 *
 * Afterwards run `pnpm install` and `pnpm build`.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { parseArgs } from 'node:util';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

const { values } = parseArgs({
  // pnpm forwards a literal `--`; ignore positionals.
  args: process.argv.slice(2).filter((a) => a !== '--'),
  options: {
    name: { type: 'string' },
    scope: { type: 'string' },
    accent: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
  },
});

function fail(message) {
  process.stderr.write(`rename: ${message}\n`);
  process.exit(1);
}

const name = values.name?.trim();
const scope = values.scope?.trim();
if (!name) fail('missing --name "Display Name"');
if (!scope || !/^@[a-z0-9-]+$/.test(scope)) fail('missing or invalid --scope (e.g. @bistro)');
if (values.accent && !/^#[0-9a-fA-F]{6}$/.test(values.accent)) fail('--accent must be #RRGGBB');

const slug = name
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');
if (!slug) fail('--name must contain latin letters or digits');

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  'dist',
  '.turbo',
  'coverage',
  'design',
  'playwright-report',
  'test-results',
  'generated',
  '.husky',
]);
const TEXT_EXT = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.yml',
  '.yaml',
  '.css',
  '.prisma',
  '.example',
  '.hbs',
  '.html',
  '',
]);
const SKIP_FILES = new Set(['pnpm-lock.yaml', 'rename.mjs', 'PROMPT_WEB_FULLSTACK_TEMPLATE.md']);

/** Ordered replacements; scope first so `@servo/` is not caught by the slug rule. */
const rules = [
  [/@servo\//g, `${scope}/`],
  [/"name": "servo-web"/g, `"name": "${slug}"`],
  [/\bservo-(dev|prod|uploads)\b/g, `${slug}-$1`],
  [/\bServo\b/g, name],
  [
    /postgresql:\/\/servo(:[^@]*)?@([^/]+)\/servo(_test)?\b/g,
    `postgresql://${slug}$1@$2/${slug.replace(/-/g, '_')}$3`,
  ],
  [/\bservo\.local\b/g, `${slug}.local`],
];

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) yield* walk(full);
    else if (
      !SKIP_FILES.has(entry) &&
      (TEXT_EXT.has(extname(entry)) || entry.startsWith('.env') || entry === 'Dockerfile')
    )
      yield full;
  }
}

let changed = 0;
for (const file of walk(ROOT)) {
  const before = readFileSync(file, 'utf8');
  let after = before;
  for (const [re, to] of rules) after = after.replace(re, to);
  if (values.accent && file.replace(/\\/g, '/').endsWith('packages/design-tokens/src/tokens.ts')) {
    after = after.replace(/#3D4A99/gi, values.accent.toUpperCase());
  }
  if (after !== before) {
    changed += 1;
    process.stdout.write(`${values['dry-run'] ? '[dry-run] ' : ''}${relative(ROOT, file)}\n`);
    if (!values['dry-run']) writeFileSync(file, after);
  }
}

process.stdout.write(
  `\n${changed} file(s) ${values['dry-run'] ? 'would change' : 'changed'}. Next: pnpm install && pnpm build\n`,
);
