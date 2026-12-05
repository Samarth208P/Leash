import {
  isAddressEqual,
  keccak256,
  parseTransaction,
  recoverTransactionAddress,
  toHex,
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
  type TransactionSerialized,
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
interface FeeQuote {
  gas: bigint;
  gasPrice?: bigint | undefined;
  maxFeePerGas?: bigint | undefined;
  maxPriorityFeePerGas?: bigint | undefined;
}

/** A remote wallet's signed response is untrusted until recovered and matched to the request. */
async function validateSignedTransaction(
  serialized: Hex,
  intent: TransactionIntent,
  nonce: number,
  feeCap: bigint,
  quote?: FeeQuote,
) {
  const tx = parseTransaction(serialized);
  if (tx.type !== 'eip1559' && tx.type !== 'legacy')
    throw new Error('Unsupported signed transaction type');
  const fee = tx.type === 'legacy' ? tx.gasPrice : tx.maxFeePerGas;
  if (
    tx.chainId !== intent.chain_id ||
    tx.nonce !== nonce ||
    !tx.to ||
    !isAddressEqual(tx.to, intent.to) ||
    (tx.data ?? '0x').toLowerCase() !== intent.data.toLowerCase() ||
    (tx.value ?? 0n) !== intent.value ||
    !tx.gas ||
    tx.gas > 100_000_000n ||
    (intent.gas !== undefined && tx.gas !== intent.gas) ||
    fee === undefined ||
    fee <= 0n ||
    fee > feeCap ||
    (tx.type === 'eip1559' &&
      ((tx.accessList?.length ?? 0) > 0 || (tx.maxPriorityFeePerGas ?? 0n) > fee)) ||
    (quote &&
      (tx.gas !== quote.gas ||
        (tx.type === 'legacy'
          ? quote.gasPrice !== fee || quote.maxFeePerGas !== undefined
          : quote.maxFeePerGas !== fee ||
            quote.gasPrice !== undefined ||
            (quote.maxPriorityFeePerGas ?? 0n) !== (tx.maxPriorityFeePerGas ?? 0n)))) ||
    !isAddressEqual(
      await recoverTransactionAddress({
        serializedTransaction: serialized as TransactionSerialized,
      }),
      intent.sender,
    )
  )
    throw new Error('Signed transaction differs from approved operation or fee quote');
}

/** The signing wallet stays with the operator. This module never creates or stores their private key. */
export function createJournaledExecutor(input: {
  client: PublicClient;
  wallet: WalletClient;
  journal: TransactionJournal;
  maxFeePerGas: bigint;
  /** Recheck consent after a potentially slow wallet interaction and before every broadcast. */
  beforeBroadcast?: () => Promise<void>;
}): TransactionExecutor {
  const { client, wallet, journal, maxFeePerGas } = input;
  if (maxFeePerGas <= 0n) throw new Error('A positive fee cap is required');
  const execute = async (requested: TransactionIntent) => {
    const intent = { ...requested };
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
        if (keccak256(prior.serialized) !== prior.transaction_hash)
          throw new Error('Stored transaction hash mismatch');
        await validateSignedTransaction(prior.serialized, intent, prior.nonce, maxFeePerGas);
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
      const quote = {
        gas: prepared.gas,
        gasPrice: prepared.gasPrice,
        maxFeePerGas: prepared.maxFeePerGas,
        maxPriorityFeePerGas: prepared.maxPriorityFeePerGas,
      };
      const serialized = await wallet.signTransaction({
        ...prepared,
        account: wallet.account!,
        chain: sepolia,
      });
      await validateSignedTransaction(serialized, intent, nonce, maxFeePerGas, quote);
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
    await input.beforeBroadcast?.();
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
