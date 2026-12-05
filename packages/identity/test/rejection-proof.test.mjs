import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encodeErrorResult, parseAbi } from 'viem';
import { requireWhitelistRejection } from '../scripts/prove-rejection.mjs';
import { RECEIPT_SELECTOR } from '../dist/index.js';

const target = '0x1111111111111111111111111111111111111111';
const account = '0x2222222222222222222222222222222222222222';
const broadcaster = '0x3333333333333333333333333333333333333333';
const abi = parseAbi([
  'error TargetNotWhitelisted(address target,bytes4 functionSelector)',
  'error Unauthorized()',
]);
const input = { target, account, broadcaster, data: '0x12345678', blockNumber: 42n };
const rejecting = (data) => ({
  call: async (call) => {
    assert.equal(call.blockNumber, 42n);
    assert.equal(call.value, 0n);
    throw { cause: { data } };
  },
});

test('only exact Bloxchain target and selector rejection is admitted', async () => {
  const data = encodeErrorResult({
    abi,
    errorName: 'TargetNotWhitelisted',
    args: [target, RECEIPT_SELECTOR],
  });
  await requireWhitelistRejection(rejecting(data), input);
});
test('unrelated receipt failure, wrong target/selector, provider error and successful call never become policy evidence', async () => {
  for (const data of [
    encodeErrorResult({ abi, errorName: 'Unauthorized' }),
    encodeErrorResult({
      abi,
      errorName: 'TargetNotWhitelisted',
      args: [account, RECEIPT_SELECTOR],
    }),
    encodeErrorResult({ abi, errorName: 'TargetNotWhitelisted', args: [target, '0x12345678'] }),
    undefined,
  ])
    await assert.rejects(requireWhitelistRejection(rejecting(data), input));
  await assert.rejects(requireWhitelistRejection({ call: async () => ({ data: '0x' }) }, input));
});
