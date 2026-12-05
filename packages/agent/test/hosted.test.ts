import { randomUUID } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { loadRuntimeConfig } from '../src/config.js';
import { createHostedRuntime } from '../src/hosted.js';
import { createRuntimeHandler, createRuntimeService } from '../src/server.js';
import { jobToken, summarize, verifyProof, type Job, type Summary } from '../src/index.js';

it('recovers from missing hosted configuration and serves a signed probe through the handler', async () => {
  const env: NodeJS.ProcessEnv = {};
  const runtime = createHostedRuntime(env);
  const origin = 'https://runtime.example';
  const fetch = (url: string, init?: RequestInit) => runtime(new Request(url, init));
  const unavailable = await fetch(origin + '/runtime/health');
  expect(unavailable.status).toBe(503);
  expect(await unavailable.text()).not.toContain('LEASH_AGENT_SEED');
  Object.assign(env, {
    LEASH_RUNTIME_URL: origin,
    LEASH_RUNTIME_SECRET: 'j'.repeat(32),
    LEASH_AGENT_SEED: 's'.repeat(32),
    LEASH_RECEIPT_ADDRESS: '0x' + '1'.repeat(40),
  });
  const health = await fetch(origin + '/runtime/health');
  expect(health.status).toBe(200);
  expect(health.headers.get('cache-control')).toBe('no-store');
  expect(await health.json()).toEqual({ status: 'ready', service: 'managed-research-runtime' });
  const requestId = randomUUID();
  const endpoint = `${origin}/agents/${requestId}`;
  const card = (await (await fetch(endpoint + '/.well-known/agent-card.json')).json()) as {
    url: string;
    leash_signing_key: string;
    leash_executor_address?: string;
  };
  expect(card.url).toBe(endpoint);
  expect(card.leash_executor_address).toBeUndefined();
  const job: Job = {
    request_id: requestId,
    repo: 'owner/project',
    nonce: randomUUID(),
    expires_at: Date.now() + 30000,
    operation: 'probe',
    commit: null,
  };
  const body = JSON.stringify({
    jsonrpc: '2.0',
    id: job.nonce,
    method: 'message/send',
    params: {
      message: {
        kind: 'message',
        role: 'user',
        messageId: job.nonce,
        parts: [{ kind: 'data', data: job }],
      },
    },
  });
  const options = {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + jobToken(job, env.LEASH_RUNTIME_SECRET!),
    },
    body,
  };
  const response = await fetch(endpoint, options);
  expect(response.status).toBe(200);
  const wire = (await response.json()) as { result: { parts: [{ data: unknown }] } };
  expect(verifyProof(wire.result.parts[0].data, job, card.leash_signing_key).summary).toBeNull();
  expect((await fetch(endpoint, options)).status).toBe(409);
});

it('bounds a raw hosted body before any authorization or work', async () => {
  const runtime = createHostedRuntime({
    LEASH_RUNTIME_URL: 'https://runtime.example',
    LEASH_RUNTIME_SECRET: 'j'.repeat(32),
    LEASH_AGENT_SEED: 's'.repeat(32),
  });
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.enqueue(new Uint8Array(5000));
    },
    cancel() {
      cancelled = true;
    },
  });
  const request = new Request('https://runtime.example/agents/' + randomUUID(), {
    method: 'POST',
    body: stream,
    duplex: 'half',
  } as RequestInit);
  expect((await runtime(request)).status).toBe(503);
  expect(cancelled).toBe(true);
});

it('refuses receipt signing custody in the API-shared hosted environment', async () => {
  const runtime = createHostedRuntime({
    LEASH_RUNTIME_URL: 'https://runtime.example',
    LEASH_RUNTIME_SECRET: 'j'.repeat(32),
    LEASH_AGENT_SEED: 's'.repeat(32),
    LEASH_RUNTIME_EXECUTOR_SEED: 'e'.repeat(32),
    LEASH_RECEIPT_ADDRESS: '0x' + '1'.repeat(40),
    LEASH_MAX_FEE_WEI: '1000000000',
  });
  const health = await runtime(new Request('https://runtime.example/runtime/health'));
  expect(health.status).toBe(503);
  const card = await runtime(
    new Request('https://runtime.example/agents/' + randomUUID() + '/.well-known/agent-card.json'),
  );
  expect(card.status).toBe(503);
  expect(await card.text()).not.toContain('leash_executor_address');
});

it('bounds concurrent signed research jobs and recovers capacity after completion', async () => {
  const secret = 'j'.repeat(32);
  const releases: ((summary: Summary) => void)[] = [];
  const run = vi.fn(() => new Promise<Summary>((resolve) => releases.push(resolve)));
  const service = createRuntimeService({
    origin: 'https://runtime.example',
    secret,
    seed: 's'.repeat(32),
    run,
  });
  const submit = () => {
    const job: Job = {
      request_id: randomUUID(),
      repo: 'owner/project',
      nonce: randomUUID(),
      expires_at: Date.now() + 30000,
      operation: 'repo-summary-v1',
      commit: 'a'.repeat(40),
    };
    return service({
      path: '/agents/' + job.request_id,
      method: 'POST',
      authorization: 'Bearer ' + jobToken(job, secret),
      signal: new AbortController().signal,
      readBody: async () => ({
        jsonrpc: '2.0',
        id: job.nonce,
        method: 'message/send',
        params: {
          message: {
            kind: 'message',
            role: 'user',
            messageId: job.nonce,
            parts: [{ kind: 'data', data: job }],
          },
        },
      }),
    });
  };
  const active = Array.from({ length: 8 }, submit);
  await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(8));
  expect((await submit()).status).toBe(429);
  const summary = summarize(
    'a'.repeat(40),
    '# Project\n\nThis public project has a useful description.',
  );
  releases.forEach((release) => release(summary));
  expect((await Promise.all(active)).every((response) => response.status === 200)).toBe(true);
  const retry = submit();
  await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(9));
  releases[8]!(summary);
  expect((await retry).status).toBe(200);
});

it.each([
  { LEASH_RUNTIME_URL: 'https://runtime.example/path' },
  { LEASH_AGENT_SEED: 'j'.repeat(32) },
  { LEASH_RUNTIME_EXECUTOR_SEED: 'e'.repeat(32) },
  {
    LEASH_RUNTIME_EXECUTOR_SEED: 'e'.repeat(32),
    LEASH_RECEIPT_ADDRESS: 'not-an-address',
    LEASH_MAX_FEE_WEI: '1',
  },
  {
    LEASH_RUNTIME_EXECUTOR_SEED: 'e'.repeat(32),
    LEASH_RECEIPT_ADDRESS: '0x' + '1'.repeat(40),
    LEASH_MAX_FEE_WEI: '0',
  },
])(
  'refuses invalid or partial runtime settings without serving agent identities (%j)',
  (overrides) => {
    expect(() =>
      createRuntimeHandler(
        loadRuntimeConfig({
          LEASH_RUNTIME_URL: 'https://runtime.example',
          LEASH_RUNTIME_SECRET: 'j'.repeat(32),
          LEASH_AGENT_SEED: 's'.repeat(32),
          ...overrides,
        }),
      ),
    ).toThrow();
  },
);
