import { describe, expect, it } from 'vitest';
import { qualifiedDigest, type CheckOutcome } from '@leash/shared';
import { signerRpc } from '../src/chain-command.js';

describe('chain command inputs', () => {
  it('accepts a local wallet endpoint without credentials or a redirect parameter', () => {
    expect(signerRpc('http://127.0.0.1:8545')).toBe('http://127.0.0.1:8545/');
    for (const url of [
      'https://public.example',
      'http://127.0.0.1.example',
      'http://user@127.0.0.1',
      'http://127.0.0.1/?token=x',
    ])
      expect(() => signerRpc(url)).toThrow();
  });
  it('selects a single fresh qualified research digest and refuses ambiguity, stale data or empty results', () => {
    const now = Date.now(),
      hash = '0x' + '12'.repeat(32);
    const o: CheckOutcome = {
      result: 'passed',
      observed_at: new Date(now - 1000).toISOString(),
      expires_at: new Date(now + 5000).toISOString(),
      detail: { rubric: 'repo-summary-v1' },
      evidence: [{ kind: 'task_digest', ref: hash }],
    };
    expect(qualifiedDigest(o, now)).toBe(hash);
    for (const patch of [
      { expires_at: 'bad' },
      { result: 'failed' as const },
      { observed_at: new Date(now - 300001).toISOString() },
      { detail: {} },
      { evidence: [...o.evidence!, ...o.evidence!] },
      { evidence: [{ kind: 'task_digest', ref: '0x' + '00'.repeat(32) }] },
    ])
      expect(() => qualifiedDigest({ ...o, ...patch }, now)).toThrow();
  });
});
