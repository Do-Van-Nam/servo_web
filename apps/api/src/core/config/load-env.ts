import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { config } from 'dotenv';

/** Finds the monorepo root (the folder holding `pnpm-workspace.yaml`) above `from`. */
export function findRepoRoot(from: string): string | null {
  let dir = from;
  for (;;) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * Loads the shared root `.env` outside production. Variables already present in the
 * environment always win (`override: false`), so CI / Docker / shell values are never replaced.
 */
export function loadRootEnv(from: string = __dirname): void {
  if (process.env.NODE_ENV === 'production') return;
  const root = findRepoRoot(from);
  if (!root) return;
  const file = join(root, '.env');
  if (existsSync(file)) config({ path: file, override: false, quiet: true });
}
