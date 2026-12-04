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
      prepareTransactionRequest: vi.fn(async () => ({ gas: 21000n, maxFeePerGas: 2n })),
    } as unknown as WalletClient;
    let offline = true;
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
    const execute = createJournaledExecutor({ client, wallet, journal, maxFeePerGas: 10n });
    await expect(execute(intent)).rejects.toThrow('network interrupted');
    offline = false;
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
});
