import { describe, expect, it, vi } from 'vitest';
import { signStartState, verifyInstallState } from '@leash/github';
import {
  handleGithubCallback,
  startInstall,
  type CallbackDeps,
} from '../src/lib/participant/github';

const config = {
  slug: 'leash-test',
  clientId: 'cid',
  clientSecret: 'csecret',
  stateSecret: 's'.repeat(32),
};
const token = 'A'.repeat(43);
const requestId = '00000000-0000-4000-8000-000000000001';

function callback(query: Record<string, string>, cookieHeader?: string) {
  const url = new URL('http://127.0.0.1:3000/github/callback');
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  return new Request(url, { headers: cookieHeader ? { cookie: cookieHeader } : {} });
}
function started() {
  const start = startInstall({ token, requestId }, config, false);
  const state = new URL(start.url).searchParams.get('state')!;
  return { state, cookie: `other=1; ${start.cookie.name}=${start.cookie.value}` };
}
function deps(overrides: Partial<CallbackDeps> = {}): CallbackDeps {
  return {
    config,
    confirm: async () => ({ githubUserId: 9, githubLogin: 'octo' }),
    submit: async () => ({
      ok: true,
      data: { check: { result: 'verified', observed_at: new Date().toISOString() } },
    }),
    secure: false,
    ...overrides,
  };
}
const location = (response: Response) => new URL(response.headers.get('location')!);

describe('GitHub install start', () => {
  it('keeps the setup token out of the GitHub URL', () => {
    const start = startInstall({ token, requestId }, config, true);
    expect(start.url).toMatch(
      /^https:\/\/github\.com\/apps\/leash-test\/installations\/new\?state=/,
    );
    expect(start.url).not.toContain(token);
    expect(start.cookie.header).toContain('HttpOnly');
    expect(start.cookie.header).toContain('Secure');
  });
});

describe('GitHub callback', () => {
  it('confirms the installer, posts a verified state and returns to the setup page', async () => {
    const { state, cookie } = started();
    const submit = vi.fn(deps().submit);
    const response = await handleGithubCallback(
      callback({ state, code: 'c', installation_id: '42', setup_action: 'install' }, cookie),
      deps({ submit }),
    );
    expect(response.status).toBe(303);
    expect(location(response).pathname).toBe(`/participant/${token}`);
    expect(location(response).searchParams.get('github')).toBe('verified');
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0');
    const [sentToken, body] = submit.mock.calls[0]!;
    expect(sentToken).toBe(token);
    expect(body.installation_id).toBe(42);
    expect(verifyInstallState(body.state, 'verified', config.stateSecret)).toMatchObject({
      requestId,
      installationId: 42,
      githubUserId: 9,
    });
  });

  it('refuses a state this browser did not start', async () => {
    const { state } = started();
    const response = await handleGithubCallback(
      callback({ state, code: 'c', installation_id: '42' }, 'other=1'),
      deps(),
    );
    expect(response.status).toBe(400);
  });

  it('refuses forged or expired states', async () => {
    const forged = signStartState({ requestId }, 'x'.repeat(32)).token;
    expect((await handleGithubCallback(callback({ state: forged }), deps())).status).toBe(400);
    expect((await handleGithubCallback(callback({}), deps({ config: null }))).status).toBe(503);
  });

  it.each([
    [{ setup_action: 'request' }, {}, 'requested'],
    [{}, {}, 'incomplete'],
    [{ code: 'c', installation_id: '42' }, { confirm: async () => null }, 'not_yours'],
    [
      { code: 'c', installation_id: '42' },
      { confirm: async () => Promise.reject(new Error('down')) },
      'github_unreachable',
    ],
    [
      { code: 'c', installation_id: '42' },
      {
        submit: async () =>
          ({ ok: false, status: 503, code: 'adapter_unavailable', message: 'x' }) as const,
      },
      'api_error',
    ],
  ])('reports %j as a status', async (query, overrides, status) => {
    const { state, cookie } = started();
    const response = await handleGithubCallback(
      callback({ state, ...query }, cookie),
      deps(overrides as Partial<CallbackDeps>),
    );
    expect(location(response).searchParams.get('github')).toBe(status);
  });
});
