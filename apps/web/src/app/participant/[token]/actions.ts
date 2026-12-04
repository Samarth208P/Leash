'use server';

import {
  postConsent,
  postGithubInstalled,
  postWalletChallenge,
  postWalletVerify,
} from '@/lib/participant/client';
import type { ApiResult, ChallengeResponse, CheckResponse } from '@/lib/participant/schema';

// Thin proxies so the browser reaches the API only through this server. Each call is scoped by the
// setup token, which the API validates; no extra authority is added here.

export async function submitConsent(
  token: string,
  statement: string,
  signature: string,
): Promise<ApiResult<CheckResponse>> {
  return postConsent(token, { statement, signature });
}

export async function submitGithubInstall(
  token: string,
  installationId: number,
  state: string,
): Promise<ApiResult<CheckResponse>> {
  return postGithubInstalled(token, { installation_id: installationId, state });
}

export async function requestWalletChallenge(
  token: string,
  address: string,
): Promise<ApiResult<ChallengeResponse>> {
  return postWalletChallenge(token, { address, role: 'agent_wallet' });
}

export async function submitWalletSignature(
  token: string,
  challengeId: string,
  signature: string,
): Promise<ApiResult<CheckResponse>> {
  return postWalletVerify(token, { challenge_id: challengeId, signature });
}

export async function getAgentChallenge(token: string) {
  return (await import('@/lib/participant/client')).agentChallenge(token);
}
export async function verifyAgent(token: string, id: string, signature: string) {
  return (await import('@/lib/participant/client')).agentVerify(token, id, signature);
}

export async function reloadRequest(token: string) {
  const r = await (await import('@/lib/participant/client')).getParticipant(token);
  return r.ok ? { ok: true as const } : r;
}
