export type Fetch = typeof globalThis.fetch;

/** A GitHub HTTP failure. `status` is absent for network errors and timeouts. */
export class GithubError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'GithubError';
  }
}

export const apiVersion = '2026-03-10';

export async function githubJson<T>(
  url: string,
  init: { token?: string; method?: string; body?: unknown; headers?: Record<string, string> },
  options: { fetch?: Fetch; signal?: AbortSignal } = {},
): Promise<T> {
  const signal = options.signal
    ? AbortSignal.any([options.signal, AbortSignal.timeout(15_000)])
    : AbortSignal.timeout(15_000);
  let response: Response;
  try {
    response = await (options.fetch ?? globalThis.fetch)(url, {
      method: init.method ?? (init.body ? 'POST' : 'GET'),
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': apiVersion,
        'User-Agent': 'Leash',
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
      ...(init.body ? { body: JSON.stringify(init.body) } : {}),
      signal,
    });
  } catch {
    options.signal?.throwIfAborted();
    throw new GithubError('GitHub request failed');
  }
  // Never include response bodies in errors: they may echo credentials.
  if (!response.ok)
    throw new GithubError(`GitHub returned HTTP ${response.status}`, response.status);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
