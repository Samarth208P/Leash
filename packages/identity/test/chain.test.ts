import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type { PublicClient } from 'viem';
import { GUARD_CONTROLLER_FUNCTION_SELECTORS } from '@bloxchain/sdk';
import {
  identityPublication,
  registryVerificationKey,
  registerIdentity,
  verifyIdentity,
  type IdentityConfig,
  type TransactionExecutor,
} from '../src/chain.js';
import {
  accountPolicyDigest,
  matchesReceiptPermissions,
  RECEIPT_SELECTOR,
  officialSepolia,
} from '../src/governed.js';

const operator = '0x1111111111111111111111111111111111111111';
const registry = '0x2222222222222222222222222222222222222222';
const config: IdentityConfig = {
  operator,
  registry,
  resolver: '0x3333333333333333333333333333333333333333',
  parentRegistry: '0x4444444444444444444444444444444444444444',
  universalResolver: '0x5555555555555555555555555555555555555555',
  parentName: 'leash.eth',
  nameExpiry: 2_000_000_000n,
};
describe('identity publication and current chain evidence', () => {
  it('uses the ERC-7930 registry address in ENSIP-25 keys', () => {
    expect(registryVerificationKey(1, registry, '42')).toBe(
      `agent-registration[0x00010000010114${registry.slice(2)}][42]`,
    );
    expect(registryVerificationKey(11155111, registry, '42')).toContain('0001000003aa36a714');
    expect(() => registryVerificationKey(1, registry, '42][evil')).toThrow();
  });
  it('binds approval to public metadata, roles, destinations and expiry, excluding secrets', async () => {
    const id = randomUUID();
    const agent = {
      id,
      mode: 'provisioned' as const,
      endpoint: 'https://agent.example',
      signing_key: 'unpublished signing key',
      wallets: [],
      governed_account: {
        chain_id: 11155111 as const,
        address: config.universalResolver,
        operator,
        executor: registry,
        broadcaster: config.resolver,
        recovery: config.parentRegistry,
      },
    };
    const original = identityPublication(id, agent, config, 'Public demo');
    const { operator: owner, ...roles } = agent.governed_account;
    expect(
      identityPublication(
        id,
        {
          ...agent,
          governed_account: { ...roles, operator: owner },
        },
        config,
        'Public demo',
      ),
    ).toEqual(original);
    expect(JSON.stringify(original.metadata)).not.toContain('unpublished');
    expect(
      identityPublication(
        id,
        { ...agent, endpoint: 'https://changed.example' },
        config,
        'Public demo',
      ).approvalDigest,
    ).not.toBe(original.approvalDigest);
    expect(
      identityPublication(
        id,
        agent,
        { ...config, nameExpiry: config.nameExpiry + 1n },
        'Public demo',
      ).approvalDigest,
    ).not.toBe(original.approvalDigest);
    const execute = Object.assign(vi.fn(), { resume: vi.fn() }) as unknown as TransactionExecutor;
    await expect(
      registerIdentity({
        requestId: id,
        agent,
        config,
        description: 'Changed description',
        approvedPublicationDigest: original.approvalDigest,
        client: { ccipRead: false } as PublicClient,
        execute,
      }),
    ).rejects.toThrow('approval');
    expect(execute).not.toHaveBeenCalled();
  });
  it('requires owner/URI binding and resolves the endpoint freshly, with outage kept unavailable', async () => {
    const agent = {
      id: randomUUID(),
      mode: 'provisioned' as const,
      endpoint: 'https://agent.example',
      ens: 'agent.leash.eth',
      wallets: [],
      registry: {
        chain_id: 11155111,
        standard: 'ERC-8004' as const,
        address: registry,
        agent_id: '7',
      },
    };
    let owner = operator;
    let endpoint = agent.endpoint;
    const client = {
      ccipRead: false,
      getChainId: vi.fn(async () => 11155111),
      getBlockNumber: vi.fn(async () => 42n),
      getBlock: vi.fn(async () => ({ timestamp: 100n })),
      readContract: vi.fn(async ({ functionName }: { functionName: string }) =>
        functionName === 'isENSv2'
          ? true
          : functionName === 'ownerOf' || functionName === 'getOwner'
            ? owner
            : functionName === 'getExpiry'
              ? 1000n
              : 'approved-uri',
      ),
      getEnsText: vi.fn(async ({ key }: { key: string }) =>
        key.startsWith('agent-registration')
          ? 'attested'
          : key === 'agent-context'
            ? JSON.stringify({
                name: agent.ens,
                registry: `eip155:11155111:${registry}`,
                agent_id: '7',
              })
            : endpoint,
      ),
    } as unknown as PublicClient;
    expect(
      (await verifyIdentity({ client, agent, config, expectedUri: 'approved-uri' })).ens_binding
        .result,
    ).toBe('verified');
    owner = registry;
    expect(
      (await verifyIdentity({ client, agent, config, expectedUri: 'approved-uri' })).ens_binding
        .result,
    ).toBe('failed');
    endpoint = 'https://attacker.example';
    expect(
      (await verifyIdentity({ client, agent, config, expectedUri: 'approved-uri' })).ens_resolution
        .result,
    ).toBe('failed');
    vi.mocked(client.getChainId).mockRejectedValueOnce(new Error('RPC offline'));
    expect(
      (await verifyIdentity({ client, agent, config, expectedUri: 'approved-uri' })).ens_binding
        .result,
    ).toBe('unavailable');
  });
});
describe('Bloxchain policy constraints', () => {
  it('uses the pinned official Sepolia factory and network gas overlay', () => {
    const deployment = officialSepolia();
    expect(deployment.network.chainId).toBe(11155111);
    expect(deployment.factory.toLowerCase()).toBe('0xd0b7fb73518a6f02a06213c909ecb9f410c48da8');
    expect(deployment.gas).toBe(100_000_000n);
    expect(deployment.factory).not.toBe(deployment.implementation);
  });
  it('rejects privilege expansion, missing grants, and sign/broadcast role collapse', () => {
    const grants = [
      RECEIPT_SELECTOR,
      GUARD_CONTROLLER_FUNCTION_SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR,
    ].map((functionSelector) => ({
      functionSelector,
      grantedActionsBitmap: 8,
      handlerForSelectors: [RECEIPT_SELECTOR],
    }));
    expect(matchesReceiptPermissions(grants, 8)).toBe(true);
    expect(
      matchesReceiptPermissions(
        grants.map((p) => ({ ...p, grantedActionsBitmap: 72 })),
        8,
      ),
    ).toBe(false);
    expect(matchesReceiptPermissions(grants.slice(1), 8)).toBe(false);
    expect(() =>
      accountPolicyDigest(randomUUID(), {
        operator,
        executor: operator,
        broadcaster: registry,
        recovery: config.resolver,
        receipt: config.parentRegistry,
      }),
    ).toThrow('separate');
  });
});
