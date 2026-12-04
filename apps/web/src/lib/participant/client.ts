import type { ZodType, ZodTypeDef } from 'zod';
import * as mock from './mock';
import {
  apiErrorSchema,
  challengeResponseSchema,
  checkResponseSchema,
  participantViewSchema,
  setupTokenPattern,
  type ApiResult,
  type ChallengeResponse,
  type CheckResponse,
  type ParticipantView,
} from './schema';

/**
 * Server-side client for the participant routes of the Leash API. The browser never calls the API
 * directly: the API has no CORS, and setup links are capabilities that must stay out of third-party
 * requests and referrers. Import this only from server components and server actions.
 */

/** The labeled in-memory mock is for local UI development only and refuses to run in production. */
export function isMockMode(): boolean {
  if (process.env.LEASH_API_MOCK !== '1') return false;
  if (process.env.NODE_ENV === 'production')
    throw new Error('LEASH_API_MOCK must not be enabled in a production build');
  return true;
}

function apiBase(): string {
  return process.env.LEASH_API_URL ?? 'http://127.0.0.1:3002';
}

const notFound = {
  ok: false,
  status: 404,
  code: 'not_found',
  message: 'Setup link not found or expired',
} as const;

async function call<T>(
  token: string,
  suffix: string,
  schema: ZodType<T, ZodTypeDef, unknown>,
  body?: unknown,
): Promise<ApiResult<T>> {
  if (!setupTokenPattern.test(token)) return notFound;
  // Typed so `cache` (added to RequestInit by Next.js) also compiles under plain Node types in tests.
  const init: RequestInit & { cache: 'no-store' } = {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? null : JSON.stringify(body),
    cache: 'no-store',
    redirect: 'error',
    // The API bounds each provider call to 15 seconds.
    signal: AbortSignal.timeout(20_000),
  };
  let response: Response;
  try {
    response = await fetch(`${apiBase()}/participant/${token}${suffix}`, init);
  } catch {
    return {
      ok: false,
      status: 0,
      code: 'api_unreachable',
      message: 'The Leash API could not be reached',
    };
  }
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(json);
    return parsed.success
      ? { ok: false, status: response.status, ...parsed.data.error }
      : {
          ok: false,
          status: response.status,
          code: 'http_error',
          message: `Request failed (${response.status})`,
        };
  }
  const parsed = schema.safeParse(json);
  return parsed.success
    ? { ok: true, data: parsed.data }
    : {
        ok: false,
        status: 502,
        code: 'unexpected_response',
        message: 'The Leash API returned an unexpected response',
      };
}

export function getParticipant(token: string): Promise<ApiResult<ParticipantView>> {
  if (isMockMode()) return mock.getParticipant(token);
  return call(token, '', participantViewSchema);
}

export function postConsent(
  token: string,
  body: { statement: string; signature: string; operator: string },
): Promise<ApiResult<CheckResponse>> {
  if (isMockMode()) return mock.postConsent(token, body);
  return call(token, '/consent', checkResponseSchema, body);
}

export function postGithubInstalled(
  token: string,
  body: { installation_id: number; state: string },
): Promise<ApiResult<CheckResponse>> {
  if (isMockMode()) return mock.postGithubInstalled(token, body);
  return call(token, '/github-installed', checkResponseSchema, body);
}

export function postWalletChallenge(
  token: string,
  body: { address: string; role: 'agent_wallet' },
): Promise<ApiResult<ChallengeResponse>> {
  if (isMockMode()) return mock.postWalletChallenge(token, body);
  return call(token, '/wallet-challenge', challengeResponseSchema, body);
}

export function postWalletVerify(
  token: string,
  body: { challenge_id: string; signature: string },
): Promise<ApiResult<CheckResponse>> {
  if (isMockMode()) return mock.postWalletVerify(token, body);
  return call(token, '/wallet-verify', checkResponseSchema, body);
}
