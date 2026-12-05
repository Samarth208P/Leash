'use server';
import { qualifiedDigest } from '@leash/shared';
import {
  createIdentityClient,
  verifyOnleashDiscovery,
  readAccountPolicy,
  readResearchReceipt,
  verifyResult,
} from '@leash/identity';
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
    const jwks = z
      .object({
        keys: z
          .array(
            z
              .object({
                kty: z.literal('OKP'),
                crv: z.literal('Ed25519'),
                kid: z.string().max(128),
                x: z.string().max(100),
                alg: z.literal('EdDSA'),
                use: z.literal('sig'),
              })
              .strict(),
          )
          .max(32),
      })
      .parse(await r.json());
    const verify = () =>
      verifyResult(result, jwks, {
        organizationId,
        requestId,
        acceptUnexpiredWalletProof: true,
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
    const v = verify();
    const evaluate = async () => {
      const rpc = process.env.LEASH_SEPOLIA_RPC_URL;
      const receipt = process.env.LEASH_RECEIPT_ADDRESS;
      if (!rpc || !receipt || !/^0x[0-9a-fA-F]{40}$/.test(receipt))
        return 'Not evaluated. The receiver needs a configured Sepolia RPC and receipt contract.';
      const agent = v.agent,
        account = agent?.governed_account;
      if (!agent || !account || v.state !== 'completed' || v.failed_steps.length)
        return 'Ineligible. The report has incomplete checks or lacks a governed account.';
      const addr = (value: string) =>
        z
          .string()
          .regex(/^0x[0-9a-fA-F]{40}$/)
          .parse(value) as `0x${string}`;
      try {
        const expectedResultHash = qualifiedDigest(v.checks.sample_task);
        const client = createIdentityClient(rpc);
        const [id, policy, observation] = await Promise.all([
          verifyOnleashDiscovery(client, agent),
          readAccountPolicy(
            client,
            addr(account.address),
            {
              operator: addr(account.operator),
              executor: addr(account.executor),
              recovery: addr(account.recovery),
              broadcaster: addr(account.broadcaster),
              receipt: addr(receipt),
            },
            requestId,
          ),
          readResearchReceipt({
            client,
            account: addr(account.address),
            receipt: addr(receipt),
            requestId,
            expectedResultHash,
          }),
        ]);
        if ([id, policy, observation].some((r) => r.result !== 'verified'))
          return 'Admission withheld. Identity, permissions or the qualified receipt could not be confirmed.';
        const status = await fetch(
          (process.env.LEASH_API_URL || 'http://127.0.0.1:3002') + '/v1/result-status',
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              request_id: requestId,
              run_id: v.run_id,
              signature: result.signature,
            }),
            redirect: 'error',
            cache: 'no-store',
            signal: AbortSignal.timeout(9000),
          },
        );
        if (
          !status.ok ||
          !z.object({ current: z.literal(true) }).safeParse(await status.json()).success
        )
          return 'Admission withheld. The request no longer has a current, consented result.';
        verify(); // Recheck the signing window after potentially slow chain reads.
        return 'Eligible for admission at the time of this check.';
      } catch {
        return 'Admission withheld. Current qualification and chain evidence could not be confirmed.';
      }
    };
    return {
      ok: true as const,
      data: {
        admission: await evaluate(),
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
