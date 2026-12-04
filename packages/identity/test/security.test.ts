import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { createChallenge, verifyChallenge } from '../src/challenges.js';
import { createResultSigner, verifyEnvelope } from '../src/signing.js';

describe('request-bound proofs', () => {
  it('verifies EIP-191 and rejects a wrong signer, altered scope, and expiry', async () => {
    const account = privateKeyToAccount(generatePrivateKey());
    const challenge = createChallenge({
      id: randomUUID(),
      request_id: randomUUID(),
      kind: 'wallet',
      subject: account.address,
      role: 'agent_wallet',
      audience: 'https://leash.example',
    });
    const signature = await account.signMessage({ message: challenge.message });
    expect((await verifyChallenge(challenge, signature)).result).toBe('verified');
    const other = privateKeyToAccount(generatePrivateKey());
    expect(
      (await verifyChallenge(challenge, await other.signMessage({ message: challenge.message })))
        .result,
    ).toBe('failed');
    expect(
      (
        await verifyChallenge(
          { ...challenge, message: `${challenge.message}\nextra scope` },
          signature,
        )
      ).result,
    ).toBe('failed');
    expect(
      (await verifyChallenge(challenge, signature, new Date(Date.parse(challenge.expires_at) + 1)))
        .result,
    ).toBe('failed');
    expect(challenge.message).toContain('Role: agent_wallet');
  });
  it('verifies Ed25519 agent proof and binds its declared endpoint', async () => {
    const keys = generateKeyPairSync('ed25519');
    const challenge = createChallenge({
      id: randomUUID(),
      request_id: randomUUID(),
      kind: 'agent',
      subject: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
      role: 'agent_signing',
      audience: 'https://leash.example',
      endpoint: 'https://agent.example',
    });
    const signature = sign(null, Buffer.from(challenge.message), keys.privateKey).toString(
      'base64url',
    );
    expect((await verifyChallenge(challenge, signature)).result).toBe('verified');
    expect(
      (
        await verifyChallenge(
          {
            ...challenge,
            message: challenge.message.replace('https://agent.example', 'https://attacker.example'),
          },
          signature,
        )
      ).result,
    ).toBe('failed');
    expect((await verifyChallenge(challenge, 'invalid')).result).toBe('failed');
  });
});
describe('signed result envelopes', () => {
  it('verifies exact bytes and rejects altered payload, key and algorithm', () => {
    const privateKey = generateKeyPairSync('ed25519')
      .privateKey.export({ type: 'pkcs8', format: 'pem' })
      .toString();
    const signer = createResultSigner(privateKey);
    const payload = {
      request_id: randomUUID(),
      organization_id: randomUUID(),
      checks: { runtime: 'unavailable' },
    };
    const envelope = signer.sign(payload);
    expect(verifyEnvelope(envelope, signer.jwks)).toEqual(payload);
    expect(() =>
      verifyEnvelope(
        { ...envelope, payload: Buffer.from('{}').toString('base64url') },
        signer.jwks,
      ),
    ).toThrow('Invalid signature');
    expect(() => verifyEnvelope({ ...envelope, key_id: 'different' }, signer.jwks)).toThrow();
    expect(() => verifyEnvelope(envelope, { keys: [] })).toThrow();
    expect(createResultSigner(privateKey).keyId).toBe(signer.keyId);
    expect(JSON.stringify(signer.jwks)).not.toContain('PRIVATE');
  });
});
