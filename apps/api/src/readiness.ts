import { bounded } from './adapters.js';

export const readinessTimeoutMs = 5_000;

/** Keep the slot occupied until the database settles, even if callers already timed out. */
export function createReadinessCheck(observe: (signal: AbortSignal) => Promise<void>) {
  let active: Promise<void> | undefined;
  return () =>
    (active ??= bounded(
      (signal) =>
        Promise.resolve()
          .then(() => observe(signal))
          .finally(() => {
            active = undefined;
          }),
      readinessTimeoutMs,
    ));
}
