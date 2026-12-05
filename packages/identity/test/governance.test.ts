import { describe, it, expect, vi } from 'vitest';
import {
  custom,
  createPublicClient,
  encodeFunctionResult,
  decodeFunctionData,
  keccak256,
  toHex,
  zeroHash,
  type Abi,
  type Address,
  type Hex,
} from 'viem';
import { basicFactoryAbi } from '@bloxchain/sdk/abi/BasicFactory';
import { basicAccountAbi } from '@bloxchain/sdk/abi/BasicAccount';
import { GUARD_CONTROLLER_FUNCTION_SELECTORS } from '@bloxchain/sdk';
import { parseAbi } from 'viem';
import {
  accountPolicyDigest,
  configureReceiptPolicy,
  EXECUTOR_ROLE,
  officialSepolia,
  readAccountPolicy,
  RECEIPT_BROADCASTER_ROLE,
  RECEIPT_SELECTOR,
  receiptRequestHash,
} from '../src/governed.js';
import {
  readResearchReceipt,
  authorizeResearchReceipt,
  submitGovernedReceipt,
} from '../src/receipts.js';

const requestId = 'ff000000-0000-4000-8000-000000000001';
const addr = (n: number): Address => `0x${n.toString(16).padStart(40, '0')}`;
const account = addr(6),
  policy = {
    operator: addr(1),
    executor: addr(2),
    broadcaster: addr(3),
    recovery: addr(4),
    receipt: addr(5),
  };
const deployment = officialSepolia();
const resultHash = keccak256(toHex('research'));
const blockHash = keccak256(toHex('block'));
const approvedPolicyDigest = accountPolicyDigest(requestId, policy);
const receiptAbi = parseAbi([
  'function permissions(bytes32) view returns (address,uint64)',
  'function receipts(bytes32) view returns (bytes32)',
  'function organizer() view returns (address)',
]);
const definitionAbi = parseAbi([
  'function getRolePermissions() pure returns ((bytes32[] roleHashes, (bytes4 functionSelector,uint16 grantedActionsBitmap,bytes4[] handlerForSelectors)[] functionPermissions))',
]);
const handler = GUARD_CONTROLLER_FUNCTION_SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR;

function setup(overrides: Record<string, unknown> = {}, chain = 11155111) {
  const now = BigInt(Math.floor(Date.now() / 1000));
  const request = vi.fn(async ({ method, params = [] }: { method: string; params?: unknown[] }) => {
    if (method === 'eth_chainId') return toHex(chain);
    if (method === 'eth_getBlockByNumber')
      return { number: '0x15', timestamp: toHex(now), hash: blockHash, transactions: [] };
    if (method === 'eth_getCode')
      return (
        overrides.runtime ??
        '0x363d3d373d3d3d363d73' +
          deployment.implementation.slice(2).toLowerCase() +
          '5af43d82803e903d91602b57fd5bf3'
      );
    if (method !== 'eth_call') throw new Error('Unexpected RPC call: ' + method);
    const tx = params[0] as { to: Address; data: Hex };
    const abi: Abi =
      tx.to.toLowerCase() === deployment.factory.toLowerCase()
        ? basicFactoryAbi
        : tx.to.toLowerCase() === policy.receipt.toLowerCase()
          ? receiptAbi
          : tx.to.toLowerCase() === account.toLowerCase()
            ? basicAccountAbi
            : definitionAbi;
    const { functionName, args = [] } = decodeFunctionData({ abi, data: tx.data });
    const defaults: Record<string, unknown> = {
      implementation: deployment.implementation,
      predictClone: account,
      isClone: true,
      owner: policy.operator,
      getRecovery: policy.recovery,
      getBroadcasters: [policy.broadcaster],
      getSupportedRoles: [
        keccak256(toHex('OWNER_ROLE')),
        keccak256(toHex('RECOVERY_ROLE')),
        keccak256(toHex('BROADCASTER_ROLE')),
        EXECUTOR_ROLE,
        RECEIPT_BROADCASTER_ROLE,
      ],
      getAuthorizedWallets: args[0] === EXECUTOR_ROLE ? [policy.executor] : [policy.broadcaster],
      getRolePermissions: { roleHashes: [], functionPermissions: [] },
      getActiveRolePermissions: ![EXECUTOR_ROLE, RECEIPT_BROADCASTER_ROLE].includes(args[0] as Hex)
        ? (overrides.protocolGrants ?? [])
        : [RECEIPT_SELECTOR, handler].map((functionSelector) => ({
            functionSelector,
            grantedActionsBitmap: args[0] === EXECUTOR_ROLE ? 8 : 64,
            handlerForSelectors: [RECEIPT_SELECTOR],
          })),
      getFunctionWhitelistTargets: [policy.receipt],
      getTimeLockPeriodSec: 86400n,
      getHooks: [],
      permissions: [account, now + 900n],
      receipts: resultHash,
      organizer: addr(8),
    };
    const result = overrides[functionName] ?? defaults[functionName];
    if (result === undefined) throw new Error('Missing fixture ' + functionName);
    return encodeFunctionResult({ abi, functionName, result });
  });
  const client = createPublicClient({
    transport: custom({ request }, { retryCount: 0 }),
    cacheTime: 0,
  });
  const execute = Object.assign(
    vi.fn(async (): Promise<Hex> => {
      throw new Error('unexpected broadcast');
    }),
    { resume: vi.fn(async () => undefined) },
  );
  return {
    client,
    execute,
    request,
    now,
    common: { client, requestId, account, policy, approvedPolicyDigest, execute },
  };
}
describe('request-scoped governance', () => {
  it('pins every contract read to the observed block and attests the factory, clone, participants and exact grants', async () => {
    const { client, request } = setup();
    const observation = await readAccountPolicy(client, account, policy, requestId);
    expect(observation).toMatchObject({ result: 'verified', detail: { block_hash: blockHash } });
    for (const [rpc] of request.mock.calls)
      if (['eth_call', 'eth_getCode'].includes(rpc.method)) expect(rpc.params?.[1]).toBe('0x15');
  });
  it.each([
    { predictClone: addr(7) },
    { runtime: '0x1234' },
    { isClone: false },
    {
      protocolGrants: [
        {
          functionSelector: RECEIPT_SELECTOR,
          grantedActionsBitmap: 8,
          handlerForSelectors: [RECEIPT_SELECTOR],
        },
      ],
    },
    { getAuthorizedWallets: [policy.executor, addr(9)] },
    { getSupportedRoles: [EXECUTOR_ROLE] },
    { getHooks: [addr(9)] },
    { getFunctionWhitelistTargets: [policy.receipt, addr(9)] },
  ])('rejects a mismatched policy %o', async (overrides) => {
    const { client } = setup(overrides);
    expect((await readAccountPolicy(client, account, policy, requestId)).result).toBe('failed');
  });
  it('does not request any signature on a clone for another request', async () => {
    const { common } = setup({ predictClone: addr(9) });
    const sign = vi.fn();
    await expect(
      configureReceiptPolicy({ ...common, signConfiguration: sign, maxGasPrice: 1n }),
    ).rejects.toThrow('approved request clone');
    await expect(
      submitGovernedReceipt({ ...common, resultHash, maxGasPrice: 1n, signReceipt: sign }),
    ).rejects.toThrow('account policy');
    expect(sign).not.toHaveBeenCalled();
    expect(common.execute).not.toHaveBeenCalled();
  });
  it('refuses configuration signatures when recovery authority has changed', async () => {
    const { common } = setup({ getRecovery: addr(9) });
    const signConfiguration = vi.fn();
    await expect(
      configureReceiptPolicy({ ...common, signConfiguration, maxGasPrice: 1n }),
    ).rejects.toThrow('Account administration');
    expect(signConfiguration).not.toHaveBeenCalled();
    expect(common.execute).not.toHaveBeenCalled();
  });
  it('does not authorize an already granted request or let another organizer sign', async () => {
    const { common, now } = setup();
    await expect(
      authorizeResearchReceipt({ ...common, organizer: addr(8), expiresAt: now + 300n }),
    ).rejects.toThrow('already has');
    await expect(
      authorizeResearchReceipt({ ...common, organizer: addr(9), expiresAt: now + 300n }),
    ).rejects.toThrow('Invalid receipt organizer');
    expect(common.execute).not.toHaveBeenCalled();
  });
  it('returns observed matching receipt on retry without signing another action', async () => {
    const { common } = setup();
    const signReceipt = vi.fn();
    expect(
      await submitGovernedReceipt({ ...common, resultHash, maxGasPrice: 1n, signReceipt }),
    ).toMatchObject({ result: 'verified', detail: { result_hash: resultHash } });
    expect(signReceipt).not.toHaveBeenCalled();
    expect(common.execute).not.toHaveBeenCalled();
  });
  it.each([
    [{ permissions: [addr(9), 9999999999n] }, 'authorization_inactive'],
    [{ permissions: [account, 10n] }, 'authorization_inactive'],
    [{ receipts: zeroHash }, 'receipt_missing'],
    [{ receipts: blockHash }, 'hash_mismatch'],
  ] as const)(
    'reports absent, revoked, wrong-account, and conflicting receipts',
    async (overrides, reason) => {
      const { client } = setup(overrides);
      expect(
        await readResearchReceipt({
          client,
          requestId,
          receipt: policy.receipt,
          account,
          expectedResultHash: resultHash,
        }),
      ).toMatchObject({ result: 'failed', detail: { reason } });
    },
  );
  it('never reports verified on an unsupported chain or a malformed request', async () => {
    const { client } = setup({}, 1);
    expect(
      (await readResearchReceipt({ client, requestId, receipt: policy.receipt, account })).result,
    ).toBe('unavailable');
    expect(() => receiptRequestHash('-'.repeat(36))).toThrow();
  });
});
