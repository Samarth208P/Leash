import { request } from 'node:https';
import { resolvePublicTarget } from './egress.js';
import type { Adapters } from './adapters.js';

type Proof = Parameters<NonNullable<Adapters['verifyAgentEndpoint']>>[0];
const bodyLimit = 4096;

/** Proofs belong to the declared endpoint's path, not another tenant on the same origin. */
export function endpointProofUrl(endpoint: string, challengeId: string) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(challengeId))
    throw Error('Invalid challenge ID');
  const url = new URL(endpoint);
  if (url.search || url.hash) throw Error('Endpoint proof requires a query-free HTTPS endpoint');
  url.pathname = url.pathname.replace(/\/$/, '') + '/.well-known/leash-challenges/' + challengeId;
  return url.href;
}
export function matchesProof(
  body: string,
  expected: Pick<Proof, 'requestId' | 'challengeId' | 'signature'>,
) {
  try {
    const proof = JSON.parse(body);
    return (
      proof?.request_id === expected.requestId &&
      proof?.challenge_id === expected.challengeId &&
      proof?.signature === expected.signature
    );
  } catch {
    return false;
  }
}

/** Never send the expected signature or arbitrary headers to the endpoint. Pin TCP to validated DNS. */
export const verifyAgentEndpoint: NonNullable<Adapters['verifyAgentEndpoint']> = async (input) => {
  const signal = AbortSignal.any([input.signal, AbortSignal.timeout(8_000)]);
  signal.throwIfAborted();
  const { url, target } = await resolvePublicTarget(
    endpointProofUrl(input.endpoint, input.challengeId),
  );
  signal.throwIfAborted();
  return new Promise<boolean>((resolve, reject) => {
    const req = request(
      {
        hostname: target.address,
        family: target.family,
        servername: url.hostname,
        method: 'GET',
        path: url.pathname,
        port: 443,
        agent: false,
        signal,
        headers: { Host: url.host, Accept: 'application/json' },
      },
      (response) => {
        response.on('error', reject);
        const status = response.statusCode ?? 0;
        if (
          status !== 200 ||
          !/^application\/json(?:\s*;|$)/i.test(response.headers['content-type'] ?? '')
        ) {
          response.destroy();
          if (status >= 500 || status === 429) reject(Error('Endpoint unavailable'));
          else resolve(false);
          return;
        }
        const buffers: Buffer[] = [];
        let total = 0;
        response.on('data', (chunk: Buffer) => {
          total += chunk.length;
          if (total > bodyLimit) {
            resolve(false);
            response.destroy();
            return;
          }
          buffers.push(chunk);
        });
        response.once('end', () =>
          resolve(matchesProof(Buffer.concat(buffers).toString('utf8'), input)),
        );
        response.once('aborted', () => reject(Error('Incomplete endpoint proof')));
      },
    );
    req.on('error', reject);
    req.end();
  });
};
