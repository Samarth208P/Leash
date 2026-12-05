'use server';
import { createPublicKey } from 'node:crypto';
import { cookies } from 'next/headers';
import { z } from 'zod';
import {
  resultPayloadSchema,
  createRequestSchema,
  refreshSchema,
  runtimeMetricsSchema,
} from '@leash/shared';
import { setupTokenPattern } from './participant/schema';
const view = resultPayloadSchema.omit({
  version: true,
  issued_at: true,
  expires_at: true,
  run_id: true,
});
const envelope = z.object({
  version: z.literal('1'),
  algorithm: z.literal('Ed25519'),
  key_id: z.string(),
  payload: z.string(),
  signature: z.string(),
});
const uuid = z.string().uuid(),
  idem = z.string().regex(/^[a-zA-Z0-9_.:-]{8,128}$/);
const base = () => process.env.LEASH_API_URL || 'http://127.0.0.1:3002';
const name = 'onleash-org';
type Reply<T> = { ok: true; data: T } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });
async function api<T>(
  path: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  body?: unknown,
  id?: string,
): Promise<Reply<T>> {
  try {
    const credential = (await cookies()).get(name)?.value;
    const res = await fetch(base() + '/v1/agent-requests' + path, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        ...(credential ? { Authorization: 'Bearer ' + credential } : {}),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(id ? { 'Idempotency-Key': id } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!res.ok)
      return fail(
        (
          {
            401: 'Connect with a valid organization key to continue.',
            403: 'This organization does not have access.',
            404: 'This request could not be found.',
            409: 'The request changed or a run is active. Reload its details.',
            429: 'Too many requests. Wait a moment and retry.',
            503: 'The integration is unavailable. Try again later.',
          } as Record<number, string>
        )[res.status] ??
          'The API rejected this action (' + res.status + '). Check your inputs and retry.',
      );
    const parsed = schema.safeParse(await res.json());
    return parsed.success
      ? { ok: true, data: parsed.data }
      : fail('The API returned an unexpected response.');
  } catch {
    return fail('Could not reach the onleash API. Please try again.');
  }
}
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/dashboard',
};
async function organizationSession(path: 'session' | 'logout', credential: string) {
  return fetch(base() + '/v1/platform/organization/' + path, {
    method: 'POST',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
    headers: { Authorization: 'Bearer ' + credential, 'content-type': 'application/json' },
    body: '{}',
  });
}
export async function connectOrg(key: string) {
  if (typeof key !== 'string' || !key.trim() || key.length > 512)
    return fail('Enter your organization key.');
  // Exchange the long-lived key once for a one-hour session; only the session reaches the cookie.
  try {
    const res = await organizationSession('session', key.trim());
    if (res.status === 401) return fail('Connect with a valid organization key to continue.');
    if (res.status === 429) return fail('Too many requests. Wait a moment and retry.');
    if (!res.ok) return fail('The API rejected this action (' + res.status + '). Please retry.');
    const parsed = z
      .object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/) })
      .safeParse(await res.json());
    if (!parsed.success) return fail('The API returned an unexpected response.');
    (await cookies()).set(name, parsed.data.token, { ...cookieOptions, maxAge: 3600 });
    return { ok: true as const, data: true };
  } catch {
    return fail('Could not reach the onleash API. Please try again.');
  }
}
export async function disconnectOrg() {
  const jar = await cookies(),
    session = jar.get(name)?.value;
  // End the session in Leash too; clear the cookie even if the API is unreachable.
  if (session) await organizationSession('logout', session).catch(() => undefined);
  jar.set(name, '', { ...cookieOptions, maxAge: 0 });
  return { ok: true as const, data: true };
}
export async function listRequests(cursor?: string) {
  if (cursor && !uuid.safeParse(cursor).success) return fail('Invalid page cursor.');
  return api(
    '?limit=25' + (cursor ? '&before=' + cursor : ''),
    z.object({ items: z.array(view), next_cursor: uuid.nullable() }),
  );
}
export async function detail(id: string) {
  if (!uuid.safeParse(id).success) return fail('Invalid request identifier.');
  return api('/' + id, view.extend({ signed_result: envelope.nullable() }));
}
export async function metrics(id: string) {
  if (!uuid.safeParse(id).success) return fail('Invalid request identifier.');
  return api('/' + id + '/metrics', runtimeMetricsSchema);
}
export async function createRequest(input: unknown, key: string) {
  const parsed = createRequestSchema.safeParse(input);
  if (!parsed.success || !idem.safeParse(key).success)
    return fail('Check the repository, deadline, and request details.');
  if (parsed.data.existing_agent) {
    const pem = parsed.data.existing_agent.signing_key ?? '';
    try {
      if (
        !/^-----BEGIN PUBLIC KEY-----[\s\S]*-----END PUBLIC KEY-----$/.test(pem.trim()) ||
        createPublicKey(pem).asymmetricKeyType !== 'ed25519'
      )
        throw Error();
    } catch {
      return fail('Use the agent’s Ed25519 public key in PEM format. Never enter a private key.');
    }
  }
  const r = await api(
    '',
    view.extend({ setup_url: z.string().url(), setup_expires_at: z.string() }),
    parsed.data,
    key,
  );
  if (!r.ok) return r;
  const path = new URL(r.data.setup_url).pathname;
  const token = path.split('/').pop() ?? '';
  return path === '/participant/' + token && setupTokenPattern.test(token)
    ? { ok: true as const, data: { id: r.data.request_id, path, expires: r.data.setup_expires_at } }
    : fail('The API returned an invalid setup link.');
}
export async function refreshChecks(id: string, checks: unknown, key: string) {
  const p = refreshSchema.safeParse({ checks });
  if (!uuid.safeParse(id).success || !p.success || !idem.safeParse(key).success)
    return fail('Select a requested check to refresh.');
  return api('/' + id + '/refresh', z.object({ run_id: uuid, request_id: uuid }), p.data, key);
}
