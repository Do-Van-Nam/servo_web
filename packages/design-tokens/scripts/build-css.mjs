// Writes dist/tokens.css from the compiled tokens (run after tsdown).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTokensCss } from '../dist/index.js';

const out = resolve(dirname(fileURLToPath(import.meta.url)), '../dist/tokens.css');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, buildTokensCss(), 'utf8');
