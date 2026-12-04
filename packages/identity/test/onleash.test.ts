import { describe, expect, it, vi } from 'vitest';
import type { PublicClient } from 'viem';
import {
  ONLEASH_SEPOLIA as config,
  onleashIdentityConfig,
  verifyOnleashDiscovery,
  verifyOnleashParent,
} from '../src/onleash.js';

function fixture(
  options: {
    expired?: boolean;
    changedPointer?: boolean;
    outage?: boolean;
    differentOwner?: boolean;
  } = {},
) {
  const client = {
    ccipRead: false,
    getChainId: vi.fn(async () => 11155111),
    getBlockNumber: vi.fn(async () => 42n),
    getBlock: vi.fn(async () => ({ timestamp: 1900000000n })),
    getEnsAddress: vi.fn(async () => config.owner),
    getEnsText: vi.fn(async ({ key }: { key: string }) =>
      key === 'agent-endpoint[A2A]'
        ? agent.endpoint
        : JSON.stringify({
            name: agent.ens,
            registry: `eip155:11155111:${agent.registry.address}`,
            agent_id: '1',
          }),
    ),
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
        if (functionName === 'isENSv2') return true;
        if (functionName === 'getOwner')
          return address === config.ethRegistry ? config.owner : config.factory;
        if (functionName === 'ownerOf')
          return options.differentOwner ? config.owner : config.factory;
        if (functionName === 'getExpiry')
          return options.expired ? 1800000000n : config.parentExpiry;
        if (functionName === 'getResolver') return config.resolver;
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
