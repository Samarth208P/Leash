import {
  confirmInstaller,
  signStartState,
  signVerifiedState,
  verifyInstallState,
  type Installer,
} from '@leash/github';
import type { ApiResult, CheckResponse } from './schema';
import { setupTokenPattern } from './schema';

/**
 * Server-only GitHub App installation flow. The setup token never goes to GitHub: it waits in an
 * HttpOnly cookie keyed by the state's one-time nonce, and only the signed state travels.
 */
export interface GithubInstallConfig {
  slug: string;
  clientId: string;
  clientSecret: string;
  stateSecret: string;
}

export function githubInstallConfig(env = process.env): GithubInstallConfig | null {
  const slug = env.GITHUB_APP_SLUG;
  const clientId = env.GITHUB_APP_CLIENT_ID;
  const clientSecret = env.GITHUB_APP_CLIENT_SECRET;
  const stateSecret = env.LEASH_GITHUB_STATE_SECRET;
  if (!slug || !clientId || !clientSecret || !stateSecret) return null;
  if (!/^[a-z0-9-]{1,100}$/.test(slug) || Buffer.byteLength(stateSecret) < 32)
    throw new Error('Invalid GitHub App configuration');
  return { slug, clientId, clientSecret, stateSecret };
}

export const cookiePrefix = 'leash_gh_';
const cookieMaxAge = 15 * 60;

function cookie(name: string, value: string, maxAge: number, secure: boolean) {
  return [
    `${name}=${value}`,
    'Path=/github/callback',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
    ...(secure ? ['Secure'] : []),
  ].join('; ');
}

/** Builds the GitHub install URL and the cookie that remembers which setup link started it. */
export function startInstall(
  input: { token: string; requestId: string },
  config: GithubInstallConfig,
  secure: boolean,
) {
  if (!setupTokenPattern.test(input.token)) throw new Error('Invalid setup token');
  const { token, state } = signStartState({ requestId: input.requestId }, config.stateSecret);
  return {
    url: `https://github.com/apps/${config.slug}/installations/new?state=${encodeURIComponent(token)}`,
    cookie: {
      name: `${cookiePrefix}${state.nonce}`,
      value: input.token,
      maxAge: cookieMaxAge,
      header: cookie(`${cookiePrefix}${state.nonce}`, input.token, cookieMaxAge, secure),
    },
  };
}

export type CallbackStatus =
  | 'verified'
  | 'failed'
  | 'unavailable'
  | 'requested'
  | 'incomplete'
  | 'not_yours'
  | 'github_unreachable'
  | 'api_error';
export const callbackStatuses: readonly CallbackStatus[] = [
  'verified',
  'failed',
  'unavailable',
  'requested',
  'incomplete',
  'not_yours',
  'github_unreachable',
  'api_error',
];

export interface CallbackDeps {
  config: GithubInstallConfig | null;
  confirm?: (input: { code: string; installationId: number }) => Promise<Installer | null>;
  submit: (
    token: string,
    body: { installation_id: number; state: string },
  ) => Promise<ApiResult<CheckResponse>>;
  secure: boolean;
}

function readCookie(header: string | null, name: string) {
  for (const part of header?.split(';') ?? []) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
  return undefined;
}
const page = (status: number, text: string) =>
  new Response(text, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });

/** Handles GitHub's return after installation with user authorization. */
export async function handleGithubCallback(request: Request, deps: CallbackDeps) {
  const config = deps.config;
  if (!config) return page(503, 'GitHub installation is not set up on this Leash server.');
  const params = new URL(request.url).searchParams;
  const state = verifyInstallState(params.get('state') ?? '', 'start', config.stateSecret);
  if (!state)
    return page(400, 'This GitHub link expired or is invalid. Start again from your setup link.');
  const cookieName = `${cookiePrefix}${state.nonce}`;
  const token = readCookie(request.headers.get('cookie'), cookieName);
  if (!token || !setupTokenPattern.test(token))
    return page(
      400,
      'This browser did not start this installation. Open your setup link and start again.',
    );

  const status = await (async (): Promise<CallbackStatus> => {
    if (params.get('setup_action') === 'request') return 'requested';
    const code = params.get('code');
    const installationId = Number(params.get('installation_id'));
    if (!code || !Number.isSafeInteger(installationId) || installationId <= 0) return 'incomplete';
    const confirm =
      deps.confirm ??
      ((input) =>
        confirmInstaller(input, { clientId: config.clientId, clientSecret: config.clientSecret }));
    let installer: Installer | null;
    try {
      installer = await confirm({ code, installationId });
    } catch {
      return 'github_unreachable';
    }
    if (!installer) return 'not_yours';
    const verified = signVerifiedState(
      { requestId: state.requestId, nonce: state.nonce, installationId, ...installer },
      config.stateSecret,
    );
    const result = await deps.submit(token, { installation_id: installationId, state: verified });
    if (!result.ok) return 'api_error';
    const outcome = result.data.check.result;
    return outcome === 'verified' ? 'verified' : outcome === 'failed' ? 'failed' : 'unavailable';
  })();

  return new Response(null, {
    status: 303,
    headers: {
      location: new URL(`/participant/${token}?github=${status}`, request.url).toString(),
      'set-cookie': cookie(cookieName, '', 0, deps.secure),
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    },
  });
}
