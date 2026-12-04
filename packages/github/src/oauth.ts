import { GithubError, githubJson, type Fetch } from './http.js';

export interface OauthClient {
  clientId: string;
  clientSecret: string;
}
export interface Installer {
  githubUserId: number;
  githubLogin: string;
}

/**
 * Exchanges the one-time OAuth code from an installation callback and confirms that the returning
 * GitHub user can see the installation. The user token is used here only, then revoked.
 * Returns null when the user cannot see the installation.
 */
export async function confirmInstaller(
  input: { code: string; installationId: number },
  client: OauthClient,
  options: { fetch?: Fetch; signal?: AbortSignal } = {},
): Promise<Installer | null> {
  const exchanged = await githubJson<{ access_token?: string; error?: string }>(
    'https://github.com/login/oauth/access_token',
    {
      body: { client_id: client.clientId, client_secret: client.clientSecret, code: input.code },
      headers: { Accept: 'application/json' },
    },
    options,
  );
  const token = exchanged.access_token;
  if (!token) throw new GithubError('GitHub OAuth code exchange was rejected', 401);
  try {
    const user = await githubJson<{ id: number; login: string }>(
      'https://api.github.com/user',
      { token },
      options,
    );
    // An installer sees at most a few installations of one App; stop after ten pages.
    for (let page = 1; page <= 10; page++) {
      const result = await githubJson<{ total_count: number; installations: { id: number }[] }>(
        `https://api.github.com/user/installations?per_page=100&page=${page}`,
        { token },
        options,
      );
      if (result.installations.some((item) => item.id === input.installationId))
        return { githubUserId: user.id, githubLogin: user.login };
      if (result.installations.length < 100) break;
    }
    return null;
  } finally {
    await githubJson(
      `https://api.github.com/applications/${encodeURIComponent(client.clientId)}/token`,
      {
        method: 'DELETE',
        body: { access_token: token },
        headers: {
          Authorization: `Basic ${Buffer.from(`${client.clientId}:${client.clientSecret}`).toString('base64')}`,
        },
      },
      { ...(options.fetch ? { fetch: options.fetch } : {}) },
    ).catch(() => {});
  }
}
