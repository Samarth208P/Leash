import { describe, expect, it, vi } from 'vitest';
import { checkGithubAccess, createGithubAppApi } from '../src/access.js';
import { GithubError, githubJson } from '../src/http.js';
import { generateKeyPairSync } from 'node:crypto';

describe('GitHub transport bounds', () => {
  it.each([
    [403, { 'x-ratelimit-remaining': '0' }],
    [403, { 'retry-after': '60' }],
    [429, {}],
  ])(
    'reports HTTP %s quotas as unavailable, without exposing a credential',
    async (status, headers) => {
      const fetcher = vi.fn(async () => new Response('private provider body', { status, headers }));
      const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
      const api = createGithubAppApi({ appId: '123', privateKey, fetch: fetcher });
      expect(await checkGithubAccess(api, { installationId: 7, repo: 'owner/repo' })).toMatchObject(
        {
          result: 'unavailable',
          detail: { reason: 'github_rate_limited' },
        },
      );
      expect(fetcher).toHaveBeenCalledWith(
        'https://api.github.com/app/installations/7',
        expect.objectContaining({ redirect: 'error' }),
      );
    },
  );

  it('keeps ordinary forbidden responses distinct from provider rate limits', async () => {
    const error = await githubJson(
      'https://api.github.com/app',
      {},
      { fetch: async () => new Response('private body', { status: 403 }) },
    ).catch((error: unknown) => error);
    expect(error).toBeInstanceOf(GithubError);
    expect(error).toMatchObject({ status: 403, rateLimited: false });
    expect(String(error)).not.toContain('private body');
  });

  it('caps streamed JSON even when the content length is missing', async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(new Uint8Array(600_000));
      },
      cancel() {
        cancelled = true;
      },
    });
    await expect(
      githubJson('https://api.github.com/app', {}, { fetch: async () => new Response(body) }),
    ).rejects.toThrow('size limit');
    expect(cancelled).toBe(true);
  });
});
