import { describe, expect, it } from 'vitest';
import { endpointProofUrl, matchesProof } from '../src/endpoint-proof.js';

const id = '605e8062-6b73-4153-967a-0871a81d667e';
describe('endpoint proof', () => {
  it('loads only the target tenant path using the generated id', () => {
    expect(endpointProofUrl('https://example.org/agents/example/', id)).toBe(
      'https://example.org/agents/example/.well-known/leash-challenges/' + id,
    );
    expect(() => endpointProofUrl('https://example.org/agent?token=abc', id)).toThrow();
    expect(() => endpointProofUrl('https://example.org', '../')).toThrow();
  });
  it('requires the exact signed challenge and request', () => {
    const expected = { requestId: 'a', challengeId: id, signature: 'sig' };
    const proof = JSON.stringify({ request_id: 'a', challenge_id: id, signature: 'sig' });
    expect(matchesProof(proof, expected)).toBe(true);
    for (const key of ['signature', 'requestId', 'challengeId'])
      expect(matchesProof(proof, { ...expected, [key]: 'other' })).toBe(false);
    expect(matchesProof('null', expected)).toBe(false);
  });
});
