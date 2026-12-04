/** Opt-in fork test. All state changes go to an ephemeral Anvil instance on loopback. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { URL } from 'node:url';
import { createPublicClient, createWalletClient, http, parseAbi, toHex } from 'viem';
import { sepolia } from 'viem/chains';
import {
  ONLEASH_SEPOLIA as parent,
  onleashIdentityConfig,
  identityPublication,
  registerIdentity,
  resolveOnleashIdentity,
  createJournaledExecutor,
} from '../dist/index.js';

export async function verifyPublicationFork({ rpcUrl, actors }) {
  assert.equal(new URL(rpcUrl).hostname, '127.0.0.1');
  const transport = http(rpcUrl, { retryCount: 0, timeout: 60000 });
  const client = createPublicClient({
    chain: sepolia,
    ccipRead: false,
    transport,
    pollingInterval: 100,
    cacheTime: 0,
  });
  assert.match(await client.request({ method: 'web3_clientVersion' }), /anvil/i);
  assert.equal(await client.getChainId(), 11155111);
  const snapshot = await client.request({ method: 'evm_snapshot' });
  const wallet = (account) => createWalletClient({ account, chain: sepolia, transport });
  try {
    const [operator, issuer, writer, broadcaster, recovery] = actors.map((a) => a.account.address);
    const id = randomUUID(),
      expiry = (await client.getBlock()).timestamp + 7200n;
    const config = onleashIdentityConfig(parent.identityRegistry, expiry, {
      operator,
      issuer,
      recordWriter: writer,
    });
    const agent = {
      id,
      mode: 'provisioned',
      endpoint: 'https://research.example.org/agents/' + id,
      wallets: [],
      governed_account: {
        chain_id: 11155111,
        operator,
        executor: issuer,
        broadcaster,
        recovery,
        address: writer,
      },
    };
    const description = 'Fork-only metadata.';
    const publication = identityPublication(id, agent, config, description);
    const entries = new Map(),
      wallets = new Map();
    const journal = {
      withSenderLock: async (_sender, action) =>
        action({
          find: async (name) => entries.get(name),
          nextNonce: async (sender) =>
            Math.max(
              0,
              ...[...entries.values()].filter((e) => e.sender === sender).map((e) => e.nonce + 1),
            ),
          save: async (entry) => entries.set(entry.operation_id, entry),
        }),
    };
    for (const address of [operator, issuer, writer])
      wallets.set(
        address,
        createJournaledExecutor({
          client,
          wallet: wallet(address),
          journal,
          maxFeePerGas: 1000000000000n,
        }),
      );
    const execute = Object.assign(
      async (intent) => {
        const hash = await wallets.get(intent.sender)(intent);
        await client.request({ method: 'evm_mine' });
        return hash;
      },
      { resume: async (id, digest) => wallets.get(operator).resume(id, digest) },
    );
    const run = () =>
      registerIdentity({
        requestId: id,
        agent,
        config,
        description,
        approvedPublicationDigest: publication.approvalDigest,
        client,
        execute,
      });
    await assert.rejects(run);
    assert.equal(entries.size, 0, 'unprivileged issuer/writer must not mint');
    // Test-only fixture setup for the deployed hierarchy. No parent signer is added to the runtime.
    await client.request({ method: 'anvil_impersonateAccount', params: [parent.owner] });
    await client.request({ method: 'anvil_setBalance', params: [parent.owner, toHex(10n ** 19n)] });
    const grants = parseAbi(['function grantRootRoles(uint256 roleBitmap,address account)']);
    try {
      for (const [addr, role, who] of [
        [parent.parentRegistry, 1n, issuer],
        [parent.resolver, 1n << 4n, writer],
      ]) {
        const hash = await wallet(parent.owner).writeContract({
          address: addr,
          abi: grants,
          functionName: 'grantRootRoles',
          args: [role, who],
        });
        assert.equal((await client.waitForTransactionReceipt({ hash })).status, 'success');
      }
    } finally {
      await client.request({ method: 'anvil_stopImpersonatingAccount', params: [parent.owner] });
    }
    const result = await run();
    assert.equal(result.ens_binding.result, 'verified');
    assert.equal(result.ens_resolution.result, 'verified');
    const observed = await resolveOnleashIdentity(client, publication.name);
    assert.equal(observed.outcome.result, 'verified');
    assert.equal(observed.identity.owner, operator);
    assert.deepEqual(observed.identity.governed_account, agent.governed_account);
    assert.equal(observed.identity.registry.agent_id, result.agent.registry.agent_id);
    assert.equal(entries.size, 5);
    const retry = await run();
    assert.deepEqual(retry.agent.registry, result.agent.registry);
    assert.equal(entries.size, 5);
    await client.request({ method: 'evm_increaseTime', params: [7201] });
    await client.request({ method: 'evm_mine' });
    assert.equal((await resolveOnleashIdentity(client, publication.name)).outcome.result, 'failed');
    globalThis.console.log(
      'Passed: real TS mint, distinct ENS issuance/writer roles, five journaled transactions, readback from name, retry and expiry on loopback fork.',
    );
  } finally {
    assert(await client.request({ method: 'evm_revert', params: [snapshot] }));
  }
}
