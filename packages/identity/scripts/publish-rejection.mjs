/**
 * Publishes the public fields of a mined Bloxchain policy rejection.
 *
 * Input: the result file written by `prove-rejection.mjs --broadcast`. Nothing in it is trusted:
 * every field is checked against the qualified-agent record and re-read from Sepolia, and the
 * mined call is replayed at its block to confirm the exact `TargetNotWhitelisted` revert.
 * Output: `docs/deployments/onleash-policy-rejection.json`, which the web evidence page reads.
 *
 * Usage: node packages/identity/scripts/publish-rejection.mjs <rejection-result.json>
 * Run it soon after mining: replaying an older block needs an archive RPC
 * (set LEASH_SEPOLIA_RPC_URL).
 */
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';
import { isAddressEqual } from 'viem';
import { createIdentityClient } from '../dist/index.js';
import { requireWhitelistRejection } from './prove-rejection.mjs';

const HASH = /^0x[0-9a-fA-F]{64}$/;
const SELECTOR = /^0x[0-9a-fA-F]{8}$/;
const DIGITS = /^(0|[1-9][0-9]*)$/;
const root = fileURLToPath(new URL('../../../', import.meta.url));
export const QUALIFIED = resolve(root, 'docs/deployments/onleash-qualified-agent.json');
export const OUTPUT = resolve(root, 'docs/deployments/onleash-policy-rejection.json');

/** Checks a prove-rejection result against the live record and Sepolia; returns the public record. */
export async function publicRejectionRecord(result, live, client, now = new Date()) {
  assert.equal(result.scope, 'public_policy_rejection', 'Not a public policy rejection result');
  assert.equal(result.result, 'verified', 'The rejection was not verified');
  assert.equal(result.chain_id, 11155111, 'Not Sepolia');
  assert.equal(result.request_id, live.request_id, 'Different request');
  assert(isAddressEqual(result.account, live.governed_account), 'Different governed account');
  assert(isAddressEqual(result.executor, live.roles.executor), 'Different executor');
  assert(isAddressEqual(result.broadcaster, live.roles.broadcaster), 'Different broadcaster');
  assert(
    isAddressEqual(result.forbidden_target, live.roles.operator),
    'Unexpected forbidden target',
  );
  assert.equal(result.decoded_error, 'TargetNotWhitelisted', 'Not the whitelist rejection');
  assert.match(result.transaction_hash, HASH);
  assert.match(result.block_hash, HASH);
  assert.match(result.selector, SELECTOR);
  assert.match(result.block_number, DIGITS);
  assert.match(result.fee_paid_wei, DIGITS);

  assert.equal(await client.getChainId(), 11155111, 'RPC is not Sepolia');
  const receipt = await client.getTransactionReceipt({ hash: result.transaction_hash });
  assert.equal(receipt.status, 'reverted', 'The transaction did not revert');
  assert.equal(receipt.blockNumber.toString(), result.block_number, 'Block number differs');
  assert.equal(receipt.blockHash, result.block_hash, 'Block hash differs');
  const fee = receipt.gasUsed * receipt.effectiveGasPrice;
  assert.equal(fee.toString(), result.fee_paid_wei, 'Fee differs');
  const tx = await client.getTransaction({ hash: result.transaction_hash });
  assert(isAddressEqual(tx.from, live.roles.broadcaster), 'Not sent by the broadcaster');
  assert(tx.to && isAddressEqual(tx.to, live.governed_account), 'Not sent to the account');
  assert.equal(tx.value, 0n, 'Nonzero value');
  // Same call, same block: it must fail with the exact Bloxchain whitelist error.
  await requireWhitelistRejection(client, {
    account: live.governed_account,
    broadcaster: live.roles.broadcaster,
    data: tx.input,
    target: live.roles.operator,
    blockNumber: receipt.blockNumber,
  });

  return {
    version: 1,
    status: 'mined_rejection',
    chain_id: 11155111,
    request_id: live.request_id,
    account: live.governed_account,
    executor: live.roles.executor,
    broadcaster: live.roles.broadcaster,
    forbidden_target: live.roles.operator,
    selector: result.selector,
    decoded_error: 'TargetNotWhitelisted',
    transaction_hash: result.transaction_hash,
    block_number: result.block_number,
    block_hash: result.block_hash,
    gas_used: receipt.gasUsed.toString(),
    fee_paid_wei: result.fee_paid_wei,
    explorer_url: `https://sepolia.etherscan.io/tx/${result.transaction_hash}`,
    verified_at: now.toISOString(),
    note: 'Scripted negative test with the agent executor: a call to a target the account policy does not allow. Bloxchain reverted it on chain. It is not a decision made by the agent.',
  };
}

async function run() {
  const [resultFile, ...extra] = process.argv.slice(2);
  assert(resultFile && !extra.length, 'Usage: publish-rejection.mjs <rejection-result.json>');
  const result = JSON.parse(await readFile(resolve(resultFile), 'utf8'));
  const live = JSON.parse(await readFile(QUALIFIED, 'utf8'));
  const current = JSON.parse(await readFile(OUTPUT, 'utf8'));
  assert(
    current.status === 'not_run' || current.transaction_hash === result.transaction_hash,
    'A different rejection is already published',
  );
  const client = createIdentityClient(
    process.env.LEASH_SEPOLIA_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com',
  );
  const record = await publicRejectionRecord(result, live, client);
  await writeFile(OUTPUT, JSON.stringify(record, null, 2) + '\n');
  process.stdout.write(`Published ${record.transaction_hash} to ${OUTPUT}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  run().catch((error) => {
    // Provider errors can contain a private RPC URL; print only our own check messages.
    const reason = error instanceof assert.AssertionError ? error.message : 'chain read failed';
    process.stderr.write(`Rejection not published: ${reason}\n`);
    process.exitCode = 1;
  });
