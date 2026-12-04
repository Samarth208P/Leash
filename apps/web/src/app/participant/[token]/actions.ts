'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  getParticipant,
  postConsent,
  postGithubInstalled,
  postWalletChallenge,
  postWalletVerify,
} from '@/lib/participant/client';
import { githubInstallConfig, startInstall } from '@/lib/participant/github';
import type { ApiResult, ChallengeResponse, CheckResponse } from '@/lib/participant/schema';

// Thin proxies so the browser reaches the API only through this server. Each call is scoped by the
// setup token, which the API validates; no extra authority is added here.

export async function submitConsent(
  token: string,
  statement: string,
  signature: string,
  operator: string,
): Promise<ApiResult<CheckResponse>> {
  return postConsent(token, { statement, signature, operator });
}

export async function submitGithubInstall(
  token: string,
  installationId: number,
  state: string,
): Promise<ApiResult<CheckResponse>> {
  return postGithubInstalled(token, { installation_id: installationId, state });
}

/** Sends the participant to GitHub. The request ID comes from the API, not the browser. */
export async function startGithubInstall(token: string): Promise<{ error: string }> {
  const config = githubInstallConfig();
  if (!config) return { error: "The GitHub App isn't set up on this Leash server yet." };
  const view = await getParticipant(token);
  if (!view.ok) return { error: view.message };
  const start = startInstall(
    { token, requestId: view.data.request_id },
    config,
    process.env.NODE_ENV === 'production',
  );
  (await cookies()).set(start.cookie.name, start.cookie.value, {
    path: '/github/callback',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: start.cookie.maxAge,
  });
  redirect(start.url);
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
