import { describe, expect, it, vi } from 'vitest';
import type { PublicClient } from 'viem';
import {
  ONLEASH_SEPOLIA as config,
  onleashIdentityConfig,
  resolveOnleashIdentity,
  verifyOnleashDiscovery,
  verifyOnleashParent,
} from '../src/onleash.js';

function fixture(
  options: {
    expired?: boolean;
    changedPointer?: boolean;
    outage?: boolean;
    differentOwner?: boolean;
    replacedChildResolver?: boolean;
  } = {},
) {
  const client = {
    ccipRead: false,
    getChainId: vi.fn(async () => 11155111),
    getBlockNumber: vi.fn(async () => 42n),
    getBlock: vi.fn(async () => ({ timestamp: 1900000000n })),
    getEnsAddress: vi.fn(async () => config.owner),
    getEnsText: vi.fn(async ({ key }: { key: string }): Promise<string | null> => {
      if (key === 'agent-endpoint[a2a]') return agent.endpoint;
      if (key.startsWith('agent-registration[')) return '1';
      return JSON.stringify({
        name: agent.ens,
        registry: `eip155:11155111:${agent.registry.address}`,
        agent_id: '1',
      });
    }),
    readContract: vi.fn(
      async ({
        address,
        functionName,
        args,
      }: {
        address: string;
        functionName: string;
        args: unknown[];
      }) => {
        if (options.outage) throw new Error('RPC secret must not escape');
        if (functionName === 'tokenURI') return tokenUri();
        if (functionName === 'isENSv2') return true;
        if (functionName === 'getOwner')
          return address === config.ethRegistry ? config.owner : config.factory;
        if (functionName === 'ownerOf')
          return options.differentOwner ? config.owner : config.factory;
        if (functionName === 'getExpiry')
          return options.expired ? 1800000000n : config.parentExpiry;
        if (functionName === 'getResolver')
          return options.replacedChildResolver && address === config.parentRegistry
            ? config.factory
            : config.resolver;
        if (functionName === 'getSubregistry')
          return options.changedPointer ? config.owner : config.parentRegistry;
        if (functionName === 'verifyContract')
          return args[0] === config.resolver
            ? config.resolverImplementation
            : config.registryImplementation;
        throw new Error(`Unexpected ${address} ${functionName}`);
      },
    ),
  };
  return client;
}
const agent = {
  id: 'agent',
  mode: 'connected' as const,
  ens: 'atlas.onleash.eth',
  endpoint: 'https://agent.example',
  wallets: [],
  registry: {
    chain_id: 11155111,
    standard: 'ERC-8004' as const,
    address: config.identityRegistry,
    agent_id: '1',
  },
};

function tokenUri(overrides = {}) {
  const document = {
    type: 'https://eips.ethereum.org/EIPS/eip-8004#registration-v1',
    name: agent.ens,
    active: true,
    services: [
      { name: 'ENS', endpoint: agent.ens },
      { name: 'A2A', endpoint: agent.endpoint },
    ],
    ...overrides,
  };
  return 'data:application/json;base64,' + Buffer.from(JSON.stringify(document)).toString('base64');
}
describe('live onleash configuration and discovery boundary', () => {
  it('reads ownership, routing, expiry and provenance at one block', async () => {
    const client = fixture();
    expect((await verifyOnleashParent(client as unknown as PublicClient)).result).toBe('verified');
    for (const [call] of client.readContract.mock.calls)
      expect(call).toHaveProperty('blockNumber', 42n);
  });
  it('fails on expired parents or replaced child registries', async () => {
    for (const options of [{ expired: true }, { changedPointer: true }])
      expect((await verifyOnleashParent(fixture(options) as unknown as PublicClient)).result).toBe(
        'failed',
      );
  });
  it('keeps wrong chains and RPC outages unavailable without exposing provider errors', async () => {
    const client = fixture();
    client.getChainId.mockResolvedValue(1);
    expect((await verifyOnleashParent(client as unknown as PublicClient)).result).toBe(
      'unavailable',
    );
    expect(client.readContract).not.toHaveBeenCalled();
    const outcome = await verifyOnleashParent(fixture({ outage: true }) as unknown as PublicClient);
    expect(outcome.result).toBe('unavailable');
    expect(JSON.stringify(outcome)).not.toContain('secret');
  });
  it('verifies matching discovery and rejects another namespace before RPC reads', async () => {
    const client = fixture();
    expect((await verifyOnleashDiscovery(client as unknown as PublicClient, agent)).result).toBe(
      'verified',
    );
    client.getChainId.mockClear();
    for (const name of [
      '',
      '.',
      'atlas.other.eth',
      'atlas.onleash.eth.evil',
      'deep.atlas.onleash.eth',
    ])
      expect(
        (await verifyOnleashDiscovery(client as unknown as PublicClient, { ...agent, ens: name }))
          .result,
      ).toBe('failed');
    expect(client.getChainId).not.toHaveBeenCalled();
  });
  it('rejects a changed child resolver even when its text records match', async () => {
    const found = await resolveOnleashIdentity(
      fixture({ replacedChildResolver: true }) as unknown as PublicClient,
      agent.ens,
    );
    expect(found.outcome.result).toBe('failed');
    expect(found.identity).toBeUndefined();
  });
  it('does not treat an uppercase-only legacy endpoint as ENSIP-26 discovery', async () => {
    const client = fixture();
    const read = client.getEnsText.getMockImplementation()!;
    client.getEnsText.mockImplementation(async (input) =>
      input.key === 'agent-endpoint[a2a]' ? null : read(input),
    );
    const found = await resolveOnleashIdentity(client as unknown as PublicClient, agent.ens);
    expect(found.outcome.result).toBe('failed');
    expect(found.identity).toBeUndefined();
  });
  it('checks the child owner against the official identity token owner', async () => {
    expect(
      (
        await verifyOnleashDiscovery(
          fixture({ differentOwner: true }) as unknown as PublicClient,
          agent,
        )
      ).result,
    ).toBe('failed');
    expect(
      (
        await verifyOnleashDiscovery(fixture() as unknown as PublicClient, {
          ...agent,
          registry: { ...agent.registry, address: config.factory },
        })
      ).result,
    ).toBe('failed');
  });
  it('fails changed endpoint/context records instead of trusting supplied agent claims', async () => {
    const client = fixture();
    client.getEnsText.mockResolvedValue('https://unexpected.example');
    expect((await verifyOnleashDiscovery(client as unknown as PublicClient, agent)).result).toBe(
      'failed',
    );
  });
  it('discovers an identity from the ENS name alone, reading all records at one block', async () => {
    const client = fixture();
    const found = await resolveOnleashIdentity(
      client as unknown as PublicClient,
      'ATLAS.onleash.eth',
    );
    expect(found.identity).toEqual({
      name: agent.ens,
      owner: config.factory,
      endpoint: agent.endpoint,
      registry: agent.registry,
    });
    expect(found.outcome.evidence).toEqual([{ kind: 'block', ref: 'eip155:11155111:42' }]);
    for (const [call] of [...client.readContract.mock.calls, ...client.getEnsText.mock.calls])
      expect(call).toHaveProperty('blockNumber', 42n);
  });
  it('refuses an empty binding, oversized context, malformed token ID, changed metadata and external token URIs', async () => {
    for (const change of [
      'no_binding',
      'oversized',
      'token_id',
      'external_uri',
      'metadata',
      'duplicate_services',
      'mismatched_account',
    ]) {
      const client = fixture();
      const read = client.readContract.getMockImplementation()!;
      const text = client.getEnsText.getMockImplementation()!;
      client.readContract.mockImplementation(async (arg) => {
        if (arg.functionName === 'tokenURI') {
          if (change === 'external_uri') return 'https://agent.example/token';
          if (change === 'metadata') return tokenUri({ active: false });
          if (change === 'duplicate_services')
            return tokenUri({
              services: [
                { name: 'ENS', endpoint: agent.ens },
                { name: 'A2A', endpoint: agent.endpoint },
                { name: 'A2A', endpoint: 'https://other.example' },
              ],
            });
        }
        return read(arg);
      });
      client.getEnsText.mockImplementation(async (arg) => {
        if (arg.key.startsWith('agent-registration') && change === 'no_binding') return '';
        if (arg.key === 'agent-context') {
          if (change === 'oversized') return ' '.repeat(4097);
          const context = JSON.parse((await text(arg))!);
          if (change === 'token_id') context.agent_id = (1n << 256n).toString();
          if (change === 'mismatched_account')
            context.governed_account = {
              chain_id: 11155111,
              operator: config.factory,
              address: config.resolver,
              executor: config.owner,
              broadcaster: config.parentRegistry,
              recovery: config.ethRegistry,
            };
          return JSON.stringify(context);
        }
        return text(arg);
      });
      const found = await resolveOnleashIdentity(client as unknown as PublicClient, agent.ens);
      expect(found.identity, change).toBeUndefined();
      expect(found.outcome.result, change).toBe('failed');
    }
  });
  it('caps approved publication configuration at the real parent lifetime', () => {
    const authorities = {
      operator: config.factory,
      issuer: config.ethRegistry,
      recordWriter: config.resolver,
    };
    expect(onleashIdentityConfig(config.factory, 1900000000n, authorities)).toMatchObject(
      authorities,
    );
    expect(
      onleashIdentityConfig(agent.registry.address as `0x${string}`, 1900000000n, authorities)
        .parentRegistry,
    ).toBe(config.parentRegistry);
    expect(() =>
      onleashIdentityConfig(
        agent.registry.address as `0x${string}`,
        config.parentExpiry + 1n,
        authorities,
      ),
    ).toThrow('outlives');
  });
});
