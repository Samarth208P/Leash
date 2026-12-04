/// <reference lib="dom" />
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createResultSigner } from '@leash/identity';
import { checkNames } from '@leash/shared';
import { inspectResult } from '../src/app/verify.js';

const chain = vi.hoisted(() => ({ discovery: vi.fn(), policy: vi.fn(), receipt: vi.fn() }));
vi.mock('@leash/identity', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@leash/identity')>()),
  createIdentityClient: () => ({}),
  verifyOnleashDiscovery: chain.discovery,
  readAccountPolicy: chain.policy,
  readResearchReceipt: chain.receipt,
}));
const signer = createResultSigner(
  generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
);
const org = randomUUID(),
  request = randomUUID(),
  run = randomUUID(),
  address = '0x' + '12'.repeat(20),
  hash = '0x' + '34'.repeat(32);
function report(
  age: Partial<Record<(typeof checkNames)[number], number>> = {},
  expiredWallet = false,
) {
  const time = new Date().toISOString(),
    expiry = new Date(Date.now() + 240000).toISOString();
  return signer.sign({
    version: '1',
    request_id: request,
    organization_id: org,
    reference: 'sample',
    state: 'completed',
    requested_checks: checkNames.filter(
      (n) => !['team_membership', 'proof_of_personhood'].includes(n),
    ),
    created_at: time,
    deadline: expiry,
    agent: {
      id: 'agent',
      mode: 'provisioned',
      wallets: [],
      ens: 'agent.onleash.eth',
      governed_account: {
        chain_id: 11155111,
        address,
        operator: address,
        executor: address,
        recovery: address,
        broadcaster: address,
      },
    },
    checks: Object.fromEntries(
      checkNames.map((name) => [
        name,
        {
          result: name === 'runtime' ? 'reachable' : name === 'sample_task' ? 'passed' : 'verified',
          observed_at: new Date(Date.now() - (age[name] ?? 0)).toISOString(),
          expires_at:
            name === 'agent_wallet_control' && expiredWallet
              ? new Date(Date.now() - 1).toISOString()
              : expiry,
          method: name === 'agent_wallet_control' ? 'signed_challenge' : 'test',
          detail:
            name === 'agent_wallet_control'
              ? { role: 'agent_wallet', chain_id: 11155111 }
              : { rubric: 'repo-summary-v1' },
          evidence:
            name === 'agent_wallet_control'
              ? [{ kind: 'challenge_id', ref: randomUUID() }]
              : [{ kind: 'task_digest', ref: hash }],
        },
      ]),
    ),
    latest_run_id: run,
    run_id: run,
    issued_at: time,
    expires_at: expiry,
    failed_steps: [],
  });
}
describe('receiver admission', () => {
  let current = true;
  let fetchResult: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    current = true;
    vi.stubEnv('LEASH_API_URL', 'https://api.example');
    vi.stubEnv('LEASH_RECEIPT_ADDRESS', address);
    vi.stubEnv('LEASH_SEPOLIA_RPC_URL', 'https://rpc.example');
    for (const read of Object.values(chain))
      read.mockReset().mockResolvedValue({ result: 'verified' });
    fetchResult = vi.fn(async (url: string) => {
      if (url === 'https://api.example/.well-known/leash-keys') return Response.json(signer.jwks);
      if (url === 'https://api.example/v1/result-status') return Response.json({ current });
      throw Error('Unexpected service');
    });
    vi.stubGlobal('fetch', fetchResult);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  it('requires verified current identity, policy, matching qualified receipt and issuer status', async () => {
    const signed = report();
    const result = await inspectResult(JSON.stringify(signed), org, request);
    expect(result).toMatchObject({
      ok: true,
      data: { admission: 'Eligible for admission at the time of this check.' },
    });
    expect(chain.receipt).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: request, expectedResultHash: hash }),
    );
    expect(fetchResult).toHaveBeenLastCalledWith(
      'https://api.example/v1/result-status',
      expect.objectContaining({
        body: JSON.stringify({ request_id: request, run_id: run, signature: signed.signature }),
      }),
    );
    current = false;
    expect(await inspectResult(JSON.stringify(signed), org, request)).toMatchObject({
      ok: true,
      data: { admission: expect.stringContaining('withheld') },
    });
  });
  it.each(Object.keys(chain) as (keyof typeof chain)[])('withholds when %s fails', async (key) => {
    chain[key].mockResolvedValue({ result: 'failed' });
    expect(await inspectResult(JSON.stringify(report()), org, request)).toMatchObject({
      ok: true,
      data: { admission: expect.stringContaining('withheld') },
    });
  });
  it('honors the original wallet proof window while retaining five-minute freshness for other checks', async () => {
    expect(
      await inspectResult(JSON.stringify(report({ agent_wallet_control: 600000 })), org, request),
    ).toMatchObject({ ok: true, data: { admission: expect.stringContaining('Eligible') } });
    expect(
      await inspectResult(
        JSON.stringify(report({ agent_wallet_control: 600000 }, true)),
        org,
        request,
      ),
    ).toMatchObject({ ok: false });
    expect(
      await inspectResult(JSON.stringify(report({ agent_wallet_control: 3600001 })), org, request),
    ).toMatchObject({ ok: false });
    expect(
      await inspectResult(JSON.stringify(report({ runtime: 600000 })), org, request),
    ).toMatchObject({ ok: false });
  });
  it('rejects a changed signature before reading the chain', async () => {
    const altered = { ...report(), signature: 'A'.repeat(86) };
    expect(await inspectResult(JSON.stringify(altered), org, request)).toMatchObject({ ok: false });
    expect(chain.policy).not.toHaveBeenCalled();
  });
});
