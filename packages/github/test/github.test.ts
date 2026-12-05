import { describe, expect, it, vi } from 'vitest';
import {
  checkGithubAccess,
  confirmInstaller,
  confirmRepositoryInstaller,
  GithubError,
  signStartState,
  signVerifiedState,
  verifyInstallState,
  type GithubAppApi,
  type Installation,
} from '../src/index.js';

const secret = 'x'.repeat(32);
const now = 1_800_000_000_000;

describe('install state', () => {
  it('round-trips start and verified states', () => {
    const { token, state } = signStartState({ requestId: 'r1' }, secret, now);
    expect(verifyInstallState(token, 'start', secret, now)).toEqual(state);
    const verified = signVerifiedState(
      { requestId: 'r1', nonce: state.nonce, installationId: 7, githubUserId: 9, githubLogin: 'a' },
      secret,
      now,
    );
    expect(verifyInstallState(verified, 'verified', secret, now)).toMatchObject({
      requestId: 'r1',
      installationId: 7,
      githubUserId: 9,
    });
  });

  it('rejects tampering, wrong kind, wrong secret and expiry', () => {
    const { token } = signStartState({ requestId: 'r1' }, secret, now);
    const [payload, mac] = token.split('.') as [string, string];
    const forged = Buffer.from(
      JSON.stringify({
        ...JSON.parse(Buffer.from(payload, 'base64url').toString()),
        requestId: 'r2',
      }),
    ).toString('base64url');
    expect(verifyInstallState(`${forged}.${mac}`, 'start', secret, now)).toBeNull();
    expect(verifyInstallState(token, 'verified', secret, now)).toBeNull();
    expect(verifyInstallState(token, 'start', 'y'.repeat(32), now)).toBeNull();
    expect(verifyInstallState(token, 'start', secret, now + 16 * 60_000)).toBeNull();
    expect(verifyInstallState('garbage', 'start', secret, now)).toBeNull();
  });

  it('refuses short secrets', () => {
    expect(() => signStartState({ requestId: 'r1' }, 'short')).toThrow('32 bytes');
  });
});

describe('existing installation repository authorization', () => {
  const client = { clientId: 'cid', clientSecret: 'secret' };
  const input = {
    code: 'c',
    codeVerifier: 'v'.repeat(43),
    redirectUri: 'https://web.example/github/callback',
    repo: 'onleash/research',
  };
  function github({
    owner = 'onleash',
    repo = 'onleash/research',
    suspended = false,
    fail = false,
  } = {}) {
    return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const path = String(url);
      if (path.endsWith('/login/oauth/access_token'))
        return Response.json({ access_token: 'ephemeral-user-token' });
      if (path.endsWith('/user')) return Response.json({ id: 9, login: 'octo' });
      if (path.includes('/user/installations/7/repositories')) {
        if (fail) return new Response('private-provider-text', { status: 502 });
        return Response.json({ repositories: [{ full_name: repo }] });
      }
      if (path.includes('/user/installations?'))
        return Response.json({
          installations: [
            { id: 7, account: { login: owner }, suspended_at: suspended ? '2026-01-01' : null },
          ],
        });
      if (init?.method === 'DELETE') return new Response(null, { status: 204 });
      return new Response(null, { status: 404 });
    });
  }
  it('exchanges PKCE code, verifies exact user-visible repository and revokes the token', async () => {
    const fetch = github();
    expect(await confirmRepositoryInstaller(input, client, { fetch })).toEqual({
      installationId: 7,
      githubUserId: 9,
      githubLogin: 'octo',
    });
    expect(JSON.parse(String(fetch.mock.calls[0]![1]!.body))).toMatchObject({
      code_verifier: input.codeVerifier,
      redirect_uri: input.redirectUri,
    });
    expect(fetch.mock.calls.at(-1)?.[1]?.method).toBe('DELETE');
  });
  it.each([{ owner: 'another' }, { repo: 'onleash/other' }, { suspended: true }])(
    'refuses inaccessible or suspended installation %j',
    async (options) => {
      const fetch = github(options);
      expect(await confirmRepositoryInstaller(input, client, { fetch })).toBeNull();
      expect(fetch.mock.calls.at(-1)?.[1]?.method).toBe('DELETE');
    },
  );
  it('revokes the token after a repository lookup failure and never includes provider response text', async () => {
    const fetch = github({ fail: true });
    await expect(confirmRepositoryInstaller(input, client, { fetch })).rejects.toThrow(
      'GitHub returned HTTP 502',
    );
    expect(fetch.mock.calls.at(-1)?.[1]?.method).toBe('DELETE');
  });
  it('rejects malformed scope and verifier before contacting GitHub', async () => {
    const fetch = github();
    await expect(
      confirmRepositoryInstaller({ ...input, repo: 'owner/repo/extra' }, client, { fetch }),
    ).rejects.toThrow(GithubError);
    await expect(
      confirmRepositoryInstaller({ ...input, codeVerifier: 'short' }, client, { fetch }),
    ).rejects.toThrow(GithubError);
    expect(fetch).not.toHaveBeenCalled();
  });
});

const installation: Installation = {
  id: 7,
  suspended_at: null,
  permissions: { contents: 'read', metadata: 'read' },
  repository_selection: 'selected',
  account: { login: 'Owner' },
};
function api(overrides: Partial<Installation> = {}, failure?: unknown): GithubAppApi {
  return {
    getInstallation: async () => {
      if (failure) throw failure;
      return { ...installation, ...overrides };
    },
    createRepoToken: async () => ({ token: 't', expires_at: '2030-01-01T00:00:00Z' }),
    readRepo: async () => {},
  };
}
const input = { installationId: 7, repo: 'owner/repo' };

describe('checkGithubAccess', () => {
  it('verifies an active read-only installation that can read the repository', async () => {
    const outcome = await checkGithubAccess(api(), input);
    expect(outcome).toMatchObject({
      result: 'verified',
      evidence: [
        { kind: 'github_installation', ref: '7' },
        { kind: 'github_repository', ref: 'owner/repo' },
      ],
    });
    expect(JSON.stringify(outcome)).not.toContain('"t"');
  });

  it.each([
    [{ suspended_at: '2026-01-01T00:00:00Z' }, 'installation_suspended'],
    [{ account: { login: 'someone-else' } }, 'installation_account_mismatch'],
    [
      { permissions: { contents: 'write', metadata: 'read' } },
      'installation_permissions_not_read_only',
    ],
    [
      { permissions: { contents: 'read', issues: 'read' } },
      'installation_permissions_not_read_only',
    ],
    [{ permissions: { metadata: 'read' } }, 'installation_permissions_not_read_only'],
  ])('fails for %j', async (overrides, reason) => {
    expect((await checkGithubAccess(api(overrides), input)).detail).toEqual({ reason });
  });

  it('fails when the repository is missing and is unavailable on outages', async () => {
    expect(await checkGithubAccess(api({}, new GithubError('x', 404)), input)).toMatchObject({
      result: 'failed',
      detail: { reason: 'github_http_404' },
    });
    for (const error of [
      new GithubError('x', 502),
      new GithubError('x'),
      new GithubError('x', 401),
    ])
      expect((await checkGithubAccess(api({}, error), input)).result).toBe('unavailable');
    const missingRepo = {
      ...api(),
      readRepo: async () => Promise.reject(new GithubError('x', 404)),
    };
    expect((await checkGithubAccess(missingRepo, input)).result).toBe('failed');
  });
});

describe('confirmInstaller', () => {
  function github(installations: number[], token = 'user-token') {
    return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const path = String(url);
      if (path.endsWith('/login/oauth/access_token'))
        return Response.json(token ? { access_token: token } : { error: 'bad_verification_code' });
      if (path.endsWith('/user')) return Response.json({ id: 9, login: 'octo' });
      if (path.includes('/user/installations'))
        return Response.json({
          total_count: installations.length,
          installations: installations.map((id) => ({ id })),
        });
      if (init?.method === 'DELETE') return new Response(null, { status: 204 });
      return new Response(null, { status: 404 });
    });
  }
  const client = { clientId: 'cid', clientSecret: 'secret' };

  it('returns the GitHub user who can see the installation and revokes the token', async () => {
    const fetch = github([3, 7]);
    expect(await confirmInstaller({ code: 'c', installationId: 7 }, client, { fetch })).toEqual({
      githubUserId: 9,
      githubLogin: 'octo',
    });
    expect(fetch.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(true);
  });

  it('returns null when the user cannot see the installation', async () => {
    expect(
      await confirmInstaller({ code: 'c', installationId: 7 }, client, { fetch: github([3]) }),
    ).toBeNull();
  });

  it('throws when the code is rejected', async () => {
    await expect(
      confirmInstaller({ code: 'c', installationId: 7 }, client, {
        fetch: github([7], ''),
      }),
    ).rejects.toThrow(GithubError);
  });
});
