/** Infrastructure handed from the global setup to every e2e file. */
export type E2eInfra =
  { available: true; databaseUrl: string; redisUrl: string } | { available: false; reason: string };

declare module 'vitest' {
  export interface ProvidedContext {
    e2e: E2eInfra;
  }
}
