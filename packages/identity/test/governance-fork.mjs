/** Opt-in local EVM smoke. All signer traffic goes to a new loopback Anvil process. */
import assert from 'node:assert/strict';
import { randomUUID, randomInt } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { URL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { setInterval, clearInterval } from 'node:timers';
import {
  createPublicClient,
  createWalletClient,
  http,
  keccak256,
  toHex,
  parseEther,
  getAddress,
} from 'viem';
import { sepolia } from 'viem/chains';
import { buildMetaTxTypedData } from '@bloxchain/sdk';
import {
  accountPolicyDigest,
  provisionGovernedAccount,
  configureReceiptPolicy,
  authorizeResearchReceipt,
  submitGovernedReceipt,
  readResearchReceipt,
  revokeResearchReceipt,
  predictGovernedAccount,
} from '../dist/index.js';

const port = randomInt(20000, 60000);
const upstreamUrl = 'https://ethereum-sepolia-rpc.publicnode.com';
const publicReader = createPublicClient({ chain: sepolia, transport: http(upstreamUrl) });
const forkBlock = (await publicReader.getBlockNumber()) - 12n; // avoid latest-block propagation lag across public RPC replicas

const server = spawn(
  'anvil',
  [
    '--accounts',
    '5',
    '--mnemonic-random',
    '12',
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
    '--chain-id',
    '11155111',
    '--gas-limit',
    '200000000',
    '--fork-url',
    upstreamUrl,
    '--fork-block-number',
    forkBlock.toString(),
    '--silent',
  ],
  { windowsHide: true, stdio: ['ignore', 'ignore', 'inherit'] },
);
let startupError;
let miner;
server.on('error', (error) => {
  startupError = error;
});
try {
  const transport = http(`http://127.0.0.1:${port}`, { retryCount: 0, timeout: 60_000 });
  const client = createPublicClient({
    chain: sepolia,
    transport,
    pollingInterval: 100,
    cacheTime: 0,
  });
  let ready = false;
  for (let i = 0; i < 120 && !ready; i++) {
    if (startupError || server.exitCode !== null)
      throw (
        startupError ??
        new Error('Anvil startup failed; verify archive RPC and installed Anvil version')
      );
    await sleep(250);
    ready = await client
      .request({ method: 'web3_clientVersion' })
      .then((v) => v.toLowerCase().includes('anvil'))
      .catch(() => false);
  }
  assert(ready, 'local Anvil did not start');
  const wallet = (account) =>
    createWalletClient({ account: account.address, chain: sepolia, transport });
  const actors = (await client.request({ method: 'eth_accounts' }))
    .slice(0, 5)
    .map((address) => ({ address: getAddress(address) }));
  const [operator, executor, broadcaster, recovery, organizer] = actors;
  for (const actor of actors)
    await client.request({
      method: 'anvil_setBalance',
      params: [actor.address, toHex(parseEther('50'))],
    });
  // Ensure strict timestamp checks can run even when the pinned block is old.
  const upstream = await client.getBlock();
  process.stdout.write(`Forked Sepolia block ${upstream.number} (no public writes).\n`);
  await client.request({
    method: 'evm_setNextBlockTimestamp',
    params: [Math.max(Math.floor(Date.now() / 1000), Number(upstream.timestamp) + 1)],
  });
  await client.request({ method: 'evm_mine' });
  if (process.argv.includes('--with-identity'))
    await (
      await import('./publication-fork.mjs')
    ).verifyPublicationFork({
      rpcUrl: `http://127.0.0.1:${port}`,
      actors: actors.map((actor) => wallet(actor)),
    });
  const artifact = JSON.parse(
    await readFile(
      new URL('../../../contracts/out/ResearchReceipt.sol/ResearchReceipt.json', import.meta.url),
      'utf8',
    ),
  );
  const hash = await wallet(organizer).deployContract({
    abi: artifact.abi,
    bytecode: artifact.bytecode.object,
    args: [organizer.address],
  });
  const { contractAddress } = await client.waitForTransactionReceipt({ hash });
  assert(contractAddress);
  const policy = {
    operator: operator.address,
    executor: executor.address,
    broadcaster: broadcaster.address,
    recovery: recovery.address,
    receipt: getAddress(contractAddress),
  };
  if (process.argv.includes('--with-db')) {
    const { verifyGovernanceCommand } =
      await import('../../../apps/api/demo/governance-command.mjs');
    await verifyGovernanceCommand({
      client,
      operator: wallet(operator),
      policy,
      organizer: organizer.address,
      rpcUrl: `http://127.0.0.1:${port}`,
    });
  } else {
    // Continue producing confirmations across retries, including after an identity snapshot reverts.
    miner = setInterval(() => void client.request({ method: 'evm_mine' }).catch(() => {}), 2000);
    const requestId = randomUUID(),
      account = await predictGovernedAccount(client, requestId, policy.operator);
    const resultHash = keccak256(toHex('local research report'));
    const journal = new Map();
    const execute = Object.assign(
      async (intent) => {
        const prior = journal.get(intent.operation_id);
        if (prior) {
          assert.deepEqual(intent, prior.intent);
          return prior.hash;
        }
        const sender = actors.find(
          (actor) => actor.address.toLowerCase() === intent.sender.toLowerCase(),
        );
        assert(sender);
        const tx = await wallet(sender).sendTransaction({
          to: intent.to,
          value: intent.value,
          data: intent.data,
          ...(intent.gas ? { gas: intent.gas } : {}),
        });
        const mined = await client.waitForTransactionReceipt({ hash: tx });
        if (mined.status !== 'success') {
          const trace = await client.request({
            method: 'debug_traceTransaction',
            params: [tx, { tracer: 'callTracer' }],
          });
          const errors = [];
          function collect(node) {
            if (node.error)
              errors.push({
                type: node.type,
                error: node.error,
                output: node.output?.slice(0, 74),
                to: node.to,
                gasUsed: node.gasUsed,
              });
            for (const child of node.calls ?? []) collect(child);
          }
          collect(trace);
          throw new Error(
            'Fork action ' +
              intent.operation_id.split(':').slice(1).join(':') +
              ' failed: ' +
              JSON.stringify(errors),
          );
        }
        journal.set(intent.operation_id, { intent, hash: tx });
        await client.request({ method: 'evm_mine' });
        return tx;
      },
      {
        resume: async (id, approval) => {
          const prior = journal.get(id);
          if (!prior) return;
          assert.equal(prior.intent.authorization_digest, approval);
          return prior.intent;
        },
      },
    );
    const common = {
      client,
      policy,
      requestId,
      account,
      execute,
      approvedPolicyDigest: accountPolicyDigest(requestId, policy),
    };
    const sign = (actor) => (meta, version) =>
      wallet(actor).signTypedData(buildMetaTxTypedData(meta, account, 11155111, version));
    const maxGasPrice = 1_000_000_000_000n;
    const tx = await provisionGovernedAccount(common);
    assert.equal(tx.address, account);
    const configured = await configureReceiptPolicy({
      ...common,
      signConfiguration: sign(operator),
      maxGasPrice,
    });
    assert.equal(configured.result, 'verified');
    await authorizeResearchReceipt({
      ...common,
      organizer: organizer.address,
      expiresAt: (await client.getBlock()).timestamp + 3600n,
    });
    const submit = () =>
      submitGovernedReceipt({ ...common, resultHash, maxGasPrice, signReceipt: sign(executor) });
    assert.equal((await submit()).result, 'verified');
    const count = journal.size;
    assert.equal((await submit()).result, 'verified');
    assert.equal(journal.size, count);
    await revokeResearchReceipt({
      client,
      execute,
      receipt: contractAddress,
      requestId,
      organizer: organizer.address,
    });
    assert.equal(
      (
        await readResearchReceipt({
          client,
          account,
          requestId,
          receipt: contractAddress,
          expectedResultHash: resultHash,
        })
      ).result,
      'failed',
    );
    await assert.rejects(submit, /unavailable/);
    process.stdout.write(
      'Passed: clone, configuration, authorization, restricted receipt, retry and revoked readback on a disposable fork.\n',
    );
  }
} finally {
  clearInterval(miner);
  server.kill();
}
