import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { encodeErrorResult, parseAbi } from 'viem';
import { RECEIPT_SELECTOR } from '../dist/index.js';
import { publicRejectionRecord, QUALIFIED } from '../scripts/publish-rejection.mjs';

const live = JSON.parse(await readFile(QUALIFIED, 'utf8'));
const abi = parseAbi(['error TargetNotWhitelisted(address target,bytes4 functionSelector)']);
const hash = '0x' + 'ab'.repeat(32);
const blockHash = '0x' + 'cd'.repeat(32);
const result = () => ({
  scope: 'public_policy_rejection',
  result: 'verified',
  request_id: live.request_id,
  chain_id: 11155111,
  account: live.governed_account,
  executor: live.roles.executor,
  broadcaster: live.roles.broadcaster,
  allowed_receipt: live.receipt.address,
  forbidden_target: live.roles.operator,
  selector: RECEIPT_SELECTOR,
  decoded_error: 'TargetNotWhitelisted',
  transaction_hash: hash,
  block_number: '12300000',
  block_hash: blockHash,
  value_wei: '0',
  gas_used: '210000',
  effective_gas_price_wei: '1000',
  fee_paid_wei: '210000000',
});
const revert = (target = live.roles.operator) =>
  Object.assign(new Error('execution reverted'), {
    data: encodeErrorResult({
      abi,
      errorName: 'TargetNotWhitelisted',
      args: [target, RECEIPT_SELECTOR],
    }),
  });
const chain = (over = {}) => ({
  getChainId: async () => 11155111,
  getTransactionReceipt: async () => ({
    status: 'reverted',
    blockNumber: 12300000n,
    blockHash,
    gasUsed: 210000n,
    effectiveGasPrice: 1000n,
    ...over.receipt,
  }),
  getTransaction: async () => ({
    from: live.roles.broadcaster,
    to: live.governed_account,
    value: 0n,
    input: '0x12345678',
    ...over.tx,
  }),
  call: async (call) => {
    assert.equal(call.blockNumber, 12300000n);
    throw over.revert ?? revert();
  },
});
const now = new Date('2026-12-06T00:00:00Z');

test('a verified, mined whitelist rejection becomes a public record', async () => {
  const record = await publicRejectionRecord(result(), live, chain(), now);
  assert.equal(record.status, 'mined_rejection');
  assert.equal(record.transaction_hash, hash);
  assert.equal(record.decoded_error, 'TargetNotWhitelisted');
  assert.equal(record.forbidden_target, live.roles.operator);
  assert.equal(record.gas_used, '210000');
  assert.equal(record.explorer_url, `https://sepolia.etherscan.io/tx/${hash}`);
  assert.equal(record.verified_at, now.toISOString());
  assert.equal('typed_data_digest' in record, false);
});

test('a result that does not match the live record is refused before any chain read', async () => {
  for (const change of [
    (r) => (r.scope = 'unsigned_negative_test_proposal'),
    (r) => (r.result = 'prepared_unsigned'),
    (r) => (r.chain_id = 1),
    (r) => (r.request_id = '11111111-2222-4333-8444-555555555555'),
    (r) => (r.account = live.roles.operator),
    (r) => (r.executor = live.roles.broadcaster),
    (r) => (r.forbidden_target = live.receipt.address),
    (r) => (r.decoded_error = 'Unauthorized'),
    (r) => (r.transaction_hash = 'not-a-hash'),
  ]) {
    const r = result();
    change(r);
    await assert.rejects(publicRejectionRecord(r, live, chain(), now));
  }
});

test('chain state must match: reverted, same block and fee, right sender and exact revert', async () => {
  for (const over of [
    { receipt: { status: 'success' } },
    { receipt: { blockNumber: 12300001n } },
    { receipt: { blockHash: '0x' + 'ef'.repeat(32) } },
    { receipt: { gasUsed: 210001n } },
    { tx: { from: live.roles.executor } },
    { tx: { to: live.receipt.address } },
    { tx: { value: 1n } },
    { revert: revert(live.receipt.address) },
    { revert: new Error('nonce too low') },
  ]) {
    await assert.rejects(publicRejectionRecord(result(), live, chain(over), now));
  }
  await assert.rejects(
    publicRejectionRecord(result(), live, { ...chain(), getChainId: async () => 1 }, now),
  );
});
