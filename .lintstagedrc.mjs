/**
 * Prettier on staged files. Files are split into batches so large commits stay under the
 * Windows command-line length limit (~8 KB for cmd.exe).
 */
import { relative } from 'node:path';

const BATCH_CHARS = 3_000;

function batches(files) {
  const out = [];
  let current = [];
  let length = 0;
  for (const file of files) {
    const quoted = JSON.stringify(relative(process.cwd(), file).replaceAll('\\', '/'));
    if (current.length > 0 && length + quoted.length + 1 > BATCH_CHARS) {
      out.push(current);
      current = [];
      length = 0;
    }
    current.push(quoted);
    length += quoted.length + 1;
  }
  if (current.length > 0) out.push(current);
  return out;
}

export default {
  '*.{ts,tsx,js,mjs,cjs,json,md,yml,yaml,css}': (files) =>
    batches(files).map((batch) => `pnpm exec prettier --write --ignore-unknown ${batch.join(' ')}`),
};
