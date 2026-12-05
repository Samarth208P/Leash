import { randomUUID } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { attest, publicKey, summarize, type Job } from '@leash/agent';
import { performRuntimeCheck } from '../src/services/runtime.js';
import type { OperationContext } from '../src/adapters.js';

afterEach(() => vi.unstubAllGlobals());
it.each(['valid', 'bad-signature', 'wrong-summary', 'wrong-commit'])(
  'qualifies only a matching signed README (%s)',
  async (variant) => {
    const sha = 'a'.repeat(40),
      seed = 'x'.repeat(32),
      requestId = randomUUID(),
      text = '# Leash\n\nReads the approved public repository.';
    const endpoint = 'https://runtime.example/agents/' + requestId;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: RequestInit) => {
        if (url.startsWith('https://api.github.com/'))
          return new Response(url.includes('/commits/') ? sha : text);
        expect(url).toBe(endpoint);
        const wire = JSON.parse(String(init.body)),
          job: Job = wire.params.message.parts[0].data;
        const summary = summarize(variant === 'wrong-commit' ? 'b'.repeat(40) : sha, text);
        if (variant === 'wrong-summary') summary.heading = 'False';
        const proof = attest(variant === 'bad-signature' ? 'y'.repeat(32) : seed, job, summary);
        return Response.json({
          jsonrpc: '2.0',
          id: wire.id,
          result: { kind: 'message', role: 'agent', parts: [{ kind: 'data', data: proof }] },
        });
      }),
    );
    const context: OperationContext = {
      requestId,
      organizationId: randomUUID(),
      operationId: 'op',
      signal: new AbortController().signal,
      input: {
        action: 'provision',
        reference: 'repo',
        checks: ['operator_consent', 'github_access', 'sample_task'],
        resource_scope: { repo: 'owner/project', permissions: ['contents:read'] },
        deadline: new Date(Date.now() + 3600000).toISOString(),
        template: 'github-research-v1',
        test_id: 'repo-summary-v1',
      },
    };
    const result = await performRuntimeCheck(
      endpoint,
      'z'.repeat(32),
      publicKey(seed, requestId),
      context,
      'sample_task',
    );
    expect(result.result).toBe(variant === 'valid' ? 'passed' : 'failed');
    if (variant === 'valid')
      expect(result.evidence).toContainEqual({
        kind: 'task_digest',
        ref: expect.stringMatching(/^0x[0-9a-f]{64}$/),
      });
  },
);
