import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** Sent to GitHub when an installation starts. */
export interface StartState {
  kind: 'start';
  requestId: string;
  nonce: string;
  expiresAt: number;
}
/** Posted to the API after the web server confirmed the returning GitHub user. */
export interface VerifiedState {
  kind: 'verified';
  requestId: string;
  nonce: string;
  installationId: number;
  githubUserId: number;
  githubLogin: string;
  expiresAt: number;
}
export type InstallState = StartState | VerifiedState;

export const startStateTtlMs = 15 * 60_000;
export const verifiedStateTtlMs = 5 * 60_000;
const context = 'leash-github-state-v1.';

function key(secret: string) {
  if (Buffer.byteLength(secret) < 32)
    throw new Error('GitHub state secret must be at least 32 bytes');
  return secret;
}
const mac = (secret: string, payload: string) =>
  createHmac('sha256', key(secret))
    .update(context + payload)
    .digest();

export const newNonce = () => randomBytes(18).toString('base64url');

function encode(state: InstallState, secret: string) {
  const payload = Buffer.from(JSON.stringify({ v: 1, ...state })).toString('base64url');
  return `${payload}.${mac(secret, payload).toString('base64url')}`;
}

export function signStartState(
  input: { requestId: string; nonce?: string },
  secret: string,
  now = Date.now(),
) {
  const state: StartState = {
    kind: 'start',
    requestId: input.requestId,
    nonce: input.nonce ?? newNonce(),
    expiresAt: now + startStateTtlMs,
  };
  return { token: encode(state, secret), state };
}

export function signVerifiedState(
  input: Omit<VerifiedState, 'kind' | 'expiresAt'>,
  secret: string,
  now = Date.now(),
) {
  return encode({ ...input, kind: 'verified', expiresAt: now + verifiedStateTtlMs }, secret);
}

const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= max;
const isId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/** Returns the state only when its MAC, kind, shape and expiry all check out. */
export function verifyInstallState<K extends InstallState['kind']>(
  token: string,
  kind: K,
  secret: string,
  now = Date.now(),
): Extract<InstallState, { kind: K }> | null {
  const parts = token.split('.');
  if (parts.length !== 2 || token.length > 1024) return null;
  const [payload, signature] = parts as [string, string];
  const expected = mac(secret, payload);
  const given = Buffer.from(signature, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  let value: Record<string, unknown>;
  try {
    value = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (
    value.v !== 1 ||
    value.kind !== kind ||
    !isText(value.requestId, 64) ||
    !isText(value.nonce, 128) ||
    typeof value.expiresAt !== 'number' ||
    value.expiresAt <= now
  )
    return null;
  if (
    kind === 'verified' &&
    (!isId(value.installationId) || !isId(value.githubUserId) || !isText(value.githubLogin, 100))
  )
    return null;
  delete value.v;
  return value as unknown as Extract<InstallState, { kind: K }>;
}
