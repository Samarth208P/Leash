import { isAddressEqual, labelhash, parseAbi, type Address, type PublicClient } from 'viem';
import { normalize } from 'viem/ens';
import { httpsUrlSchema, type AgentRecord, type CheckOutcome } from '@leash/shared';
import {
  SEPOLIA_CHAIN_ID,
  ensRegistryAbi,
  identityRegistryAbi,
  type IdentityConfig,
} from './chain.js';

/** Public deployment configuration. No keys, RPC credentials or signed transactions. */
export const ONLEASH_SEPOLIA = {
  chainId: SEPOLIA_CHAIN_ID,
  parentName: 'onleash.eth',
  identityRegistry: '0x8004A818BFB912233c491871b3d84c89A494BD9e',
  owner: '0x2f35EBB0142Bf8195D599a46257D1dC9C6d49434',
  ethRegistry: '0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4',
  parentRegistry: '0xeCfD0d9b0387c46a08f98E8e15F7372A07DE7Eaa',
  resolver: '0xAC49EeFEa07120894BC8A5f42472183245f1305e',
  universalResolver: '0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe',
  factory: '0xda70306c98e97ece36f997a21368e53298572991',
  resolverImplementation: '0x115eb53f0c60696633855f90b138178fb40b2b2c',
  registryImplementation: '0x0822d199699f0a9d378617817a1439663234a126',
  parentExpiry: 1954075080n,
  registrationTransaction: '0xfa8a8dc4b1db2dcb9edc7c1b5c6174fa4c89847514d47af1575bb1eb27dd31cf',
} as const;

const parentAbi = parseAbi([
  'function getOwner(uint256 anyId) view returns(address)',
  'function getExpiry(uint256 anyId) view returns(uint64)',
  'function getSubregistry(string label) view returns(address)',
  'function getResolver(string label) view returns(address)',
]);
const factoryAbi = parseAbi(['function verifyContract(address proxy) view returns(address)']);
const v2Abi = parseAbi(['function isENSv2() view returns(bool)']);

function observation(result: CheckOutcome['result'], reason: string): CheckOutcome {
  const now = Date.now();
  return {
    result,
    method: 'onleash_sepolia_readback',
    observed_at: new Date(now).toISOString(),
    expires_at: new Date(now + 300_000).toISOString(),
    detail: { reason },
  };
}

async function parentAt(client: PublicClient, blockNumber: bigint) {
  const config = ONLEASH_SEPOLIA;
  const labelId = BigInt(labelhash('onleash'));
  const read = (functionName: 'getOwner' | 'getExpiry' | 'getResolver' | 'getSubregistry') =>
    client.readContract({
      address: config.ethRegistry,
      abi: parentAbi,
      functionName,
      args: functionName === 'getOwner' || functionName === 'getExpiry' ? [labelId] : ['onleash'],
      blockNumber,
    });
  const [owner, expiry, resolver, registry, resolverImpl, registryImpl, resolved, block, v2] =
    await Promise.all([
      read('getOwner'),
      read('getExpiry'),
      read('getResolver'),
      read('getSubregistry'),
      client.readContract({
        address: config.factory,
        abi: factoryAbi,
        functionName: 'verifyContract',
        args: [config.resolver],
        blockNumber,
      }),
      client.readContract({
        address: config.factory,
        abi: factoryAbi,
        functionName: 'verifyContract',
        args: [config.parentRegistry],
        blockNumber,
      }),
      client.getEnsAddress({
        name: config.parentName,
        universalResolverAddress: config.universalResolver,
        blockNumber,
      }),
      client.getBlock({ blockNumber }),
      client.readContract({
        address: config.universalResolver,
        abi: v2Abi,
        functionName: 'isENSv2',
        blockNumber,
      }),
    ]);
  return (
    v2 &&
    isAddressEqual(owner as Address, config.owner) &&
    (expiry as bigint) > block.timestamp &&
    isAddressEqual(resolver as Address, config.resolver) &&
    isAddressEqual(registry as Address, config.parentRegistry) &&
    isAddressEqual(resolverImpl, config.resolverImplementation) &&
    isAddressEqual(registryImpl, config.registryImplementation) &&
    !!resolved &&
    isAddressEqual(resolved, config.owner)
  );
}

async function observationBlock(client: PublicClient) {
  if (client.ccipRead !== false || (await client.getChainId()) !== SEPOLIA_CHAIN_ID)
    throw new Error('On-chain Sepolia reads required');
  return client.getBlockNumber();
}

export async function verifyOnleashParent(client: PublicClient): Promise<CheckOutcome> {
  try {
    const blockNumber = await observationBlock(client);
    const valid = await parentAt(client, blockNumber);
    return {
      ...observation(valid ? 'verified' : 'failed', 'parent_owner_expiry_pointers_and_provenance'),
      evidence: [{ kind: 'block', ref: `eip155:${SEPOLIA_CHAIN_ID}:${blockNumber}` }],
    };
  } catch {
    return observation('unavailable', 'parent_chain_read_failed');
  }
}

/** Discovery only: does not prove ERC-8004 binding, endpoint reachability or agent control. */
export async function verifyOnleashDiscovery(
  client: PublicClient,
  agent: AgentRecord,
): Promise<CheckOutcome> {
  let name: string;
  try {
    name = normalize(agent.ens ?? '');
  } catch {
    return observation('failed', 'invalid_agent_name');
  }
  try {
    const labels = name.split('.');
    if (
      labels.length !== 3 ||
      labels.slice(1).join('.') !== ONLEASH_SEPOLIA.parentName ||
      !httpsUrlSchema.safeParse(agent.endpoint).success ||
      !agent.registry ||
      agent.registry.chain_id !== SEPOLIA_CHAIN_ID ||
      !isAddressEqual(agent.registry.address as Address, ONLEASH_SEPOLIA.identityRegistry)
    )
      return observation('failed', 'expected_direct_onleash_subname_endpoint_and_registry');
    const blockNumber = await observationBlock(client);
    if (!(await parentAt(client, blockNumber)))
      return observation('failed', 'parent_configuration_changed');
    const [endpoint, context, owner, identityOwner, expiry, block] = await Promise.all([
      client.getEnsText({
        name,
        key: 'agent-endpoint[A2A]',
        universalResolverAddress: ONLEASH_SEPOLIA.universalResolver,
        blockNumber,
      }),
      client.getEnsText({
        name,
        key: 'agent-context',
        universalResolverAddress: ONLEASH_SEPOLIA.universalResolver,
        blockNumber,
      }),
      client.readContract({
        address: ONLEASH_SEPOLIA.parentRegistry,
        abi: ensRegistryAbi,
        functionName: 'getOwner',
        args: [BigInt(labelhash(labels[0]!))],
        blockNumber,
      }),
      client.readContract({
        address: ONLEASH_SEPOLIA.identityRegistry,
        abi: identityRegistryAbi,
        functionName: 'ownerOf',
        args: [BigInt(agent.registry.agent_id)],
        blockNumber,
      }),
      client.readContract({
        address: ONLEASH_SEPOLIA.parentRegistry,
        abi: ensRegistryAbi,
        functionName: 'getExpiry',
        args: [BigInt(labelhash(labels[0]!))],
        blockNumber,
      }),
      client.getBlock({ blockNumber }),
    ]);
    const expectedContext = JSON.stringify({
      name,
      registry: `eip155:${SEPOLIA_CHAIN_ID}:${agent.registry.address}`,
      agent_id: agent.registry.agent_id,
      ...(agent.governed_account ? { governed_account: agent.governed_account } : {}),
    });
    const valid =
      endpoint === agent.endpoint &&
      context === expectedContext &&
      expiry > block.timestamp &&
      isAddressEqual(owner, identityOwner);
    return {
      ...observation(valid ? 'verified' : 'failed', 'agent_discovery_record_readback'),
      evidence: [{ kind: 'block', ref: `eip155:${SEPOLIA_CHAIN_ID}:${blockNumber}` }],
    };
  } catch {
    return observation('unavailable', 'discovery_chain_read_failed');
  }
}

/** Use only after separate publication approval; this function never signs or sends. */
export function onleashIdentityConfig(
  registry: Address,
  nameExpiry: bigint,
  authorities: Pick<IdentityConfig, 'operator' | 'issuer' | 'recordWriter'>,
): IdentityConfig {
  if (nameExpiry > ONLEASH_SEPOLIA.parentExpiry) throw new Error('Subname outlives parent');
  return {
    registry,
    parentName: ONLEASH_SEPOLIA.parentName,
    parentRegistry: ONLEASH_SEPOLIA.parentRegistry,
    resolver: ONLEASH_SEPOLIA.resolver,
    universalResolver: ONLEASH_SEPOLIA.universalResolver,
    operator: authorities.operator,
    issuer: authorities.issuer,
    recordWriter: authorities.recordWriter,
    nameExpiry,
  };
}
