'use server';
import { verifyResult } from '@leash/identity';
import { z } from 'zod';
const env = z.object({
  version: z.literal('1'),
  algorithm: z.literal('Ed25519'),
  key_id: z.string().max(128),
  payload: z.string().max(262144),
  signature: z.string().max(100),
});
export async function inspectResult(raw: string, organizationId: string, requestId: string) {
  if (
    typeof raw !== 'string' ||
    raw.length > 280000 ||
    !z.string().uuid().safeParse(organizationId).success ||
    !z.string().uuid().safeParse(requestId).success
  )
    return {
      ok: false as const,
      error: 'Enter both expected IDs and a signed result under 280 KB.',
    };
  try {
    const result = env.parse(JSON.parse(raw));
    const r = await fetch(
      (process.env.LEASH_API_URL || 'http://127.0.0.1:3002') + '/.well-known/leash-keys',
      { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(9000) },
    );
    if (!r.ok) throw Error('keys');
    const jwks = await r.json();
    const v = verifyResult(result, jwks, {
      organizationId,
      requestId,
      requiredChecks: [
        'operator_consent',
        'github_access',
        'ens_binding',
        'ens_resolution',
        'account_policy',
        'runtime',
        'sample_task',
        'agent_wallet_control',
      ],
    });
    return {
      ok: true as const,
      data: {
        reference: v.reference,
        ens: v.agent?.ens ?? null,
        expires: v.expires_at,
        run: v.run_id,
      },
    };
  } catch {
    return {
      ok: false as const,
      error:
        'Could not verify the report. Check the trusted API connection, expected IDs, signature, freshness and required outcomes.',
    };
  }
}
