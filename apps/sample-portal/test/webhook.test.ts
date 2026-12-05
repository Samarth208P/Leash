/// <reference lib="dom" />
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memoryStore, type PortalStore } from '../src/server/store.js';
import { receiveWebhook } from '../src/server/webhook.js';
import { address, delivery, org, report, request, signer } from './fixtures.js';

const chain = vi.hoisted(() => ({ discovery: vi.fn(), policy: vi.fn(), receipt: vi.fn() }));
vi.mock('@leash/identity', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@leash/identity')>()),
  createIdentityClient: () => ({}),
  verifyOnleashDiscovery: chain.discovery,
  readAccountPolicy: chain.policy,
  readResearchReceipt: chain.receipt,
}));

describe('receiver webhook', () => {
  let store: PortalStore, current: boolean, keysUp: boolean;
  const receive = (raw: string, header: string | null = null, s: PortalStore | null = store) =>
    receiveWebhook(raw, header, s, org);
  beforeEach(() => {
    store = memoryStore();
    current = true;
    keysUp = true;
    vi.stubEnv('LEASH_API_URL', 'https://api.example');
    vi.stubEnv('LEASH_RECEIPT_ADDRESS', address);
    vi.stubEnv('LEASH_SEPOLIA_RPC_URL', 'https://rpc.example');
    for (const read of Object.values(chain))
      read.mockReset().mockResolvedValue({ result: 'verified' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === 'https://api.example/.well-known/leash-keys')
          return keysUp ? Response.json(signer.jwks) : new Response('down', { status: 503 });
        if (url === 'https://api.example/v1/result-status') return Response.json({ current });
        throw Error('Unexpected service');
      }),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('verifies both envelopes, unlocks the challenge and acknowledges redelivery once', async () => {
    const d = delivery();
    expect(await receive(d.raw, d.delivery_id)).toEqual({
      status: 200,
      body: { received: true, unlocked: true },
    });
    expect(await store.unlock(request)).toMatchObject({ unlocked: true, status: 'eligible' });
    expect(await receive(d.raw, d.delivery_id)).toMatchObject({
      status: 200,
      body: { duplicate: true },
    });
    expect(chain.receipt).toHaveBeenCalledTimes(1);
  });

  it('rejects a forged, altered or foreign delivery without recording it', async () => {
    const d = delivery();
    const forged = JSON.stringify({ ...JSON.parse(d.raw), signature: 'A'.repeat(86) });
    expect((await receive(forged)).status).toBe(401);
    expect((await receive(d.raw, randomUUID())).status).toBe(400);
    const foreign = delivery(report(), { organization_id: randomUUID() });
    expect((await receive(foreign.raw)).status).toBe(403);
    expect((await receive('not json')).status).toBe(400);
    expect(await store.unlock(request)).toBeNull();
    expect(chain.policy).not.toHaveBeenCalled();
  });

  it('asks Leash to retry only when a retry can help', async () => {
    const d = delivery();
    expect((await receive(d.raw, null, null)).status).toBe(503);
    keysUp = false;
    expect((await receive(d.raw)).status).toBe(503);
    keysUp = true;
    chain.receipt.mockRejectedValueOnce(Error('rpc down'));
    expect((await receive(d.raw)).status).toBe(503);
    expect(await store.unlock(request)).toBeNull();
    // The same bytes succeed once the evidence can be read.
    expect((await receive(d.raw)).body).toMatchObject({ unlocked: true });
  });

  it('keeps the challenge locked for an ineligible or stale report', async () => {
    current = false;
    expect((await receive(delivery().raw)).body).toEqual({ received: true, unlocked: false });
    expect(await store.unlock(request)).toMatchObject({ unlocked: false, status: 'withheld' });
    const stale = delivery(report({ runtime: 600000 }));
    expect(await receive(stale.raw)).toEqual({
      status: 200,
      body: { received: true, unlocked: false, reason: 'report_not_accepted' },
    });
  });

  it('does not let an older run overwrite a newer decision', async () => {
    const newer = delivery();
    expect((await receive(newer.raw)).body).toMatchObject({ unlocked: true });
    current = false;
    const older = delivery(
      report({}, false, { issued_at: new Date(Date.now() - 60000).toISOString() }),
    );
    await receive(older.raw);
    expect(await store.unlock(request)).toMatchObject({ unlocked: true });
  });
});
