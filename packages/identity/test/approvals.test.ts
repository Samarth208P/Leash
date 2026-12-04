import { randomUUID } from 'node:crypto';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { describe, expect, it } from 'vitest';
import { newApproval, approvalTypedData, verifyApproval } from '../src/approvals.js';

describe('request-specific publication and policy approvals', () => {
  it('accepts only the operator and the exact scope before expiry', async () => {
    const owner = privateKeyToAccount(generatePrivateKey());
    const other = privateKeyToAccount(generatePrivateKey());
    const c = newApproval(
      {
        purpose: 'publication',
        audience: 'https://leash.example',
        requestId: randomUUID(),
        organizationId: randomUUID(),
        operator: owner.address,
        intentDigest: `0x${'01'.repeat(32)}`,
      },
      1100,
      1000,
    );
    const sig = await owner.signTypedData(approvalTypedData(c));
    expect(await verifyApproval(c, sig, 1000)).toBe(true);
    expect(await verifyApproval(c, sig, 1100)).toBe(false);
    expect(await verifyApproval(c, sig, 999)).toBe(false);
    for (const changed of [
      { purpose: 'account_policy' as const },
      { audience: 'https://other.example' },
      { operator: other.address },
      { requestId: randomUUID() },
      { organizationId: randomUUID() },
      { nonce: `0x${'ab'.repeat(32)}` as const },
      { intentDigest: `0x${'09'.repeat(32)}` as const },
    ])
      expect(await verifyApproval({ ...c, ...changed }, sig, 1000)).toBe(false);
    expect(await verifyApproval(c, await other.signTypedData(approvalTypedData(c)), 1000)).toBe(
      false,
    );
  });
});
