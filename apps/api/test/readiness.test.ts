import { afterEach, expect, it, vi } from 'vitest';
import { createReadinessCheck, readinessTimeoutMs } from '../src/readiness.js';

afterEach(() => {
  vi.useRealTimers();
});

it('shares pending work and takes a fresh observation after success or failure', async () => {
  const observe = vi
    .fn<() => Promise<void>>()
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(undefined);
  const check = createReadinessCheck(observe);
  const first = check();
  expect(check()).toBe(first);
  await first;
  await expect(check()).rejects.toThrow('offline');
  await check();
  expect(observe).toHaveBeenCalledTimes(3);
});

it('aborts on deadline and refuses duplicate work while cancellation is pending', async () => {
  vi.useFakeTimers();
  let finish!: () => void;
  const observe = vi.fn(
    (signal: AbortSignal) =>
      new Promise<void>((resolve) => {
        expect(signal.aborted).toBe(false);
        finish = resolve;
      }),
  );
  const check = createReadinessCheck(observe);
  const first = check();
  const timedOut = expect(first).rejects.toThrow('timed out');
  await vi.advanceTimersByTimeAsync(readinessTimeoutMs);
  await timedOut;
  expect(observe.mock.calls[0]![0].aborted).toBe(true);
  expect(check()).toBe(first);
  expect(observe).toHaveBeenCalledTimes(1);
  finish();
  await vi.advanceTimersByTimeAsync(0);
  observe.mockResolvedValueOnce(undefined);
  await check();
  expect(observe).toHaveBeenCalledTimes(2);
});
