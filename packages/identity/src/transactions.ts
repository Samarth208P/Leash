import {
  isAddressEqual,
  keccak256,
  toHex,
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
} from 'viem';
import { sepolia } from 'viem/chains';
import { SEPOLIA_CHAIN_ID, type TransactionExecutor, type TransactionIntent } from './chain.js';

export interface JournalEntry {
  operation_id: string;
  sender: Address;
  chain_id: 11155111;
  nonce: number;
  intent_hash: Hex;
  serialized: Hex;
  transaction_hash: Hex;
  intent: Omit<TransactionIntent, 'value' | 'gas'> & { value: '0'; gas?: string };
}
export interface JournalSession {
  find(operationId: string): Promise<JournalEntry | undefined>;
  nextNonce(sender: Address): Promise<number>;
  save(entry: JournalEntry): Promise<void>;
}
export interface TransactionJournal {
  /** Must serialize all operations for the same sender/chain across processes, transactionally. */
  withSenderLock<T>(sender: Address, action: (session: JournalSession) => Promise<T>): Promise<T>;
}
export function transactionIntentHash(intent: TransactionIntent): Hex {
  return keccak256(
    toHex(
      JSON.stringify(
        // JSONB does not preserve object key order. Hash an explicit canonical projection,
        // so a persisted intent and the original in-memory intent have the same identity.
        {
          operation_id: intent.operation_id,
          authorization_digest: intent.authorization_digest.toLowerCase(),
          chain_id: intent.chain_id,
          sender: intent.sender.toLowerCase(),
          to: intent.to.toLowerCase(),
          data: intent.data.toLowerCase(),
          value: intent.value.toString(),
          gas: intent.gas?.toString() ?? null,
        },
      ),
    ),
  );
}
/** The signing wallet stays with the operator. This module never creates or stores their private key. */
export function createJournaledExecutor(input: {
  client: PublicClient;
  wallet: WalletClient;
  journal: TransactionJournal;
  maxFeePerGas: bigint;
}): TransactionExecutor {
  const { client, wallet, journal, maxFeePerGas } = input;
  if (maxFeePerGas <= 0n) throw new Error('A positive fee cap is required');
  const execute = async (intent: TransactionIntent) => {
    if (
      !wallet.account ||
      !isAddressEqual(wallet.account.address, intent.sender) ||
      intent.chain_id !== SEPOLIA_CHAIN_ID ||
      (await client.getChainId()) !== SEPOLIA_CHAIN_ID ||
      (await wallet.getChainId()) !== SEPOLIA_CHAIN_ID ||
      intent.value !== 0n
    )
      throw new Error('Operator sender and Sepolia chain must match the approved operation');
    const intentHash = transactionIntentHash(intent);
    const entry = await journal.withSenderLock(intent.sender, async (session) => {
      const prior = await session.find(intent.operation_id);
      if (prior) {
        if (prior.intent_hash !== intentHash)
          throw new Error('Operation ID is bound to a different transaction intent');
        return prior;
      }
      const nonce = Math.max(
        await client.getTransactionCount({ address: intent.sender, blockTag: 'pending' }),
        await session.nextNonce(intent.sender),
      );
      const prepared = await wallet.prepareTransactionRequest({
        account: wallet.account!,
        chain: sepolia,
        to: intent.to,
        data: intent.data,
        value: 0n,
        nonce,
        ...(intent.gas ? { gas: intent.gas } : {}),
      });
      const fee = prepared.maxFeePerGas ?? prepared.gasPrice ?? 0n;
      if (fee > maxFeePerGas || fee <= 0n || prepared.gas > 100_000_000n)
        throw new Error('Transaction exceeds the configured faucet gas budget');
      if ((await client.getBalance({ address: intent.sender })) < prepared.gas * fee)
        throw new Error('Insufficient faucet funds');
      const serialized = await wallet.signTransaction({
        ...prepared,
        account: wallet.account!,
        chain: sepolia,
      });
      const record: JournalEntry = {
        operation_id: intent.operation_id,
        sender: intent.sender,
        chain_id: SEPOLIA_CHAIN_ID,
        nonce,
        intent_hash: intentHash,
        serialized,
        transaction_hash: keccak256(serialized),
        intent: {
          ...intent,
          value: '0',
          ...(intent.gas !== undefined ? { gas: intent.gas.toString() } : {}),
        } as JournalEntry['intent'],
      };
      await session.save(record);
      return record;
    });
    // The durable transaction commits before the first network broadcast. Retry rebroadcasts identical bytes.
    try {
      const hash = await client.sendRawTransaction({ serializedTransaction: entry.serialized });
      if (hash !== entry.transaction_hash)
        throw new Error('RPC returned a mismatched transaction hash');
    } catch (error) {
      // A previous attempt may have broadcast successfully before the connection was interrupted.
      const found = await client
        .getTransaction({ hash: entry.transaction_hash })
        .catch(() => undefined);
      if (!found) throw error;
    }
    return entry.transaction_hash;
  };
  return Object.assign(execute, {
    async resume(operationId: string, authorizationDigest: Hex) {
      if (!wallet.account) throw new Error('Operator signer required');
      return journal.withSenderLock(wallet.account.address, async (session) => {
        const entry = await session.find(operationId);
        if (!entry) return undefined;
        if (entry.intent.authorization_digest !== authorizationDigest)
          throw new Error('Operation approval changed');
        const { gas, ...intent } = entry.intent;
        return {
          ...intent,
          value: 0n as const,
          ...(gas !== undefined ? { gas: BigInt(gas) } : {}),
        };
      });
    },
  });
}
