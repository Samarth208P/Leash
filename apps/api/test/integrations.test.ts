import { describe, expect, it } from 'vitest';
import { createAdapters } from '../src/integrations.js';
import type { OperationContext } from '../src/adapters.js';

describe('read-only chain adapter configuration', () => {
  it('does not enable chain reads without explicit RPC configuration', () => {
    expect(createAdapters({})).toEqual({});
  });
  it('keeps unimplemented checks unavailable and never installs provisioning', async () => {
    const adapters = createAdapters({ LEASH_SEPOLIA_RPC_URL: 'https://rpc.example' });
    expect(adapters.provisionAgent).toBeUndefined();
    const context = { signal: new AbortController().signal } as OperationContext;
    const result = await adapters.check!({ ...context, name: 'ens_binding', agent: null });
    expect(result.result).toBe('unavailable');
    expect(
      (await adapters.check!({ ...context, name: 'ens_resolution', agent: null })).result,
    ).toBe('unavailable');
  });
  it('honors cancellation before starting a chain read', async () => {
    const adapters = createAdapters({ LEASH_SEPOLIA_RPC_URL: 'https://rpc.example' });
    const context = { signal: AbortSignal.abort() } as OperationContext;
    await expect(
      adapters.check!({ ...context, name: 'ens_resolution', agent: null }),
    ).rejects.toThrow();
  });
});
