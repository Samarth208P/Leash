import { describe, expect, it, vi } from 'vitest';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { keccak256, type PublicClient, type WalletClient, type Hex } from 'viem';
import {
  createJournaledExecutor,
  type JournalEntry,
  type TransactionJournal,
} from '../src/transactions.js';
import type { TransactionIntent } from '../src/chain.js';

describe('durable transaction protocol', () => {
  it('journals before broadcast, resumes identical signed bytes, and rejects changed intent or approval', async () => {
    const account = privateKeyToAccount(generatePrivateKey());
    const stored = new Map<string, JournalEntry>();
    const journal: TransactionJournal = {
      withSenderLock: async (_sender, action) =>
        action({
          find: async (id) => stored.get(id),
          nextNonce: async () => stored.size,
          save: async (entry) => {
            // PostgreSQL JSONB may reorder fields before resume reconstructs the intent.
            const { value, data, ...rest } = entry.intent;
            stored.set(entry.operation_id, { ...entry, intent: { value, data, ...rest } });
          },
        }),
    };
    const to = '0x1111111111111111111111111111111111111111';
    const signTransaction = vi.fn(async () =>
      account.signTransaction({
        to,
        nonce: 0,
        value: 0n,
        gas: 21000n,
        chainId: 11155111,
        maxFeePerGas: 2n,
        maxPriorityFeePerGas: 1n,
        type: 'eip1559',
      }),
    );
    const wallet = {
      account,
      getChainId: async () => 11155111,
      signTransaction,
      prepareTransactionRequest: vi.fn(async () => ({
        gas: 21000n,
        maxFeePerGas: 2n,
        maxPriorityFeePerGas: 1n,
      })),
    } as unknown as WalletClient;
    let offline = true;
    let allowed = true;
    const broadcast: Hex[] = [];
    const client = {
      getChainId: async () => 11155111,
      getTransactionCount: async () => 0,
      getBalance: async () => 1_000_000n,
      getTransaction: async () => {
        throw new Error('not found');
      },
      sendRawTransaction: async ({ serializedTransaction }: { serializedTransaction: Hex }) => {
        expect(stored.size).toBe(1);
        broadcast.push(serializedTransaction);
        if (offline) throw new Error('network interrupted');
        return keccak256(serializedTransaction);
      },
    } as unknown as PublicClient;
    const intent: TransactionIntent = {
      operation_id: 'request:register',
      authorization_digest: `0x${'01'.repeat(32)}`,
      chain_id: 11155111,
      sender: account.address,
      to,
      data: '0x',
      value: 0n,
    };
    const execute = createJournaledExecutor({
      client,
      wallet,
      journal,
      maxFeePerGas: 10n,
      beforeBroadcast: async () => {
        if (!allowed) throw Error('Approval revoked');
      },
    });
    await expect(execute(intent)).rejects.toThrow('network interrupted');
    offline = false;
    allowed = false;
    await expect(execute(intent)).rejects.toThrow('Approval revoked');
    expect(broadcast).toHaveLength(1);
    const restarted = createJournaledExecutor({ client, wallet, journal, maxFeePerGas: 10n });
    expect(await restarted.resume(intent.operation_id, intent.authorization_digest)).toEqual(
      intent,
    );
    await restarted((await restarted.resume(intent.operation_id, intent.authorization_digest))!);
    expect(signTransaction).toHaveBeenCalledTimes(1);
    expect(broadcast[0]).toBe(broadcast[1]);
    await expect(restarted({ ...intent, data: '0x12' })).rejects.toThrow('different transaction');
    await expect(restarted.resume(intent.operation_id, '0x02')).rejects.toThrow('approval changed');
  });
  it.each([
    'chain',
    'sender',
    'nonce',
    'to',
    'data',
    'value',
    'gas',
    'fee',
    'tip',
    'access-list',
    'type',
  ])('refuses altered %s from an external signer before saving or broadcasting', async (change) => {
    const account = privateKeyToAccount(generatePrivateKey());
    const other = privateKeyToAccount(generatePrivateKey());
    const to = '0x1111111111111111111111111111111111111111';
    const save = vi.fn();
    const journal: TransactionJournal = {
      withSenderLock: (_sender, action) =>
        action({ find: async () => undefined, nextNonce: async () => 0, save }),
    };
    const client = {
      getChainId: async () => 11155111,
      getTransactionCount: async () => 0,
      getBalance: async () => 1000000n,
      sendRawTransaction: vi.fn(),
    } as unknown as PublicClient;
    const wallet = {
      account,
      getChainId: async () => 11155111,
      prepareTransactionRequest: async () => ({
        gas: 21000n,
        maxFeePerGas: 3n,
        maxPriorityFeePerGas: 1n,
      }),
      signTransaction: async () => {
        const signer = change === 'sender' ? other : account;
        const fields = {
          to: change === 'to' ? other.address : (to as typeof other.address),
          data: change === 'data' ? ('0xff' as const) : ('0x' as const),
          chainId: change === 'chain' ? 1 : 11155111,
          nonce: change === 'nonce' ? 1 : 0,
          gas: change === 'gas' ? 23000n : 21000n,
          value: change === 'value' ? 1n : 0n,
        };
        if (change === 'type')
          return signer.signTransaction({ ...fields, type: 'legacy', gasPrice: 3n });
        return signer.signTransaction({
          ...fields,
          type: 'eip1559',
          maxFeePerGas: change === 'fee' ? 4n : 3n,
          maxPriorityFeePerGas: change === 'tip' ? 2n : 1n,
          ...(change === 'access-list' ? { accessList: [{ address: to, storageKeys: [] }] } : {}),
        });
      },
    } as unknown as WalletClient;
    const execute = createJournaledExecutor({ client, wallet, journal, maxFeePerGas: 10n });
    await expect(
      execute({
        operation_id: 'request:register',
        authorization_digest: `0x${'01'.repeat(32)}`,
        chain_id: 11155111,
        sender: account.address,
        to,
        data: '0x',
        value: 0n,
      }),
    ).rejects.toThrow('Signed transaction');
    expect(save).not.toHaveBeenCalled();
    expect(client.sendRawTransaction).not.toHaveBeenCalled();
  });
});
