/* eslint-disable no-console -- the development analytics sink is the browser console by design. */
/** Product analytics abstraction. Swap the implementation without touching features. */
export interface Analytics {
  page(path: string): void;
  track(event: string, properties?: Record<string, string | number | boolean>): void;
  identify(userId: string, traits?: Record<string, string>): void;
}

/** Development implementation: logs to the browser console (debug level). */
const consoleAnalytics: Analytics = {
  page(path) {
    console.debug('[analytics] page', path);
  },
  track(event, properties) {
    console.debug('[analytics] track', event, properties ?? {});
  },
  identify(userId, traits) {
    console.debug('[analytics] identify', userId, traits ?? {});
  },
};

const noopAnalytics: Analytics = {
  page: () => undefined,
  track: () => undefined,
  identify: () => undefined,
};

export const analytics: Analytics =
  process.env.NODE_ENV === 'development' ? consoleAnalytics : noopAnalytics;
