/** Explicit operator diagnostic. Never used by the API or automatic qualification worker. */
import assert from 'node:assert/strict';
import { open, readFile, mkdir, unlink } from 'node:fs/promises';
import { resolve, join, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';
import process from 'node:process';
import {
  createWalletClient,
  http,
  encodeAbiParameters,
  encodeFunctionData,
  decodeErrorResult,
  decodeFunctionData,
  hashTypedData,
  isAddressEqual,
  keccak256,
  parseAbi,
  parseTransaction,
  recoverTypedDataAddress,
  toHex,
  zeroAddress,
} from 'viem';
import { sepolia } from 'viem/chains';
import {
  GuardController,
  GUARD_CONTROLLER_FUNCTION_SELECTORS,
  TxAction,
  buildMetaTxTypedData,
  metaTxDeadlineFor,
} from '@bloxchain/sdk';
import { basicAccountAbi } from '@bloxchain/sdk/abi/BasicAccount';
import {
  accountPolicyDigest,
  createIdentityClient,
  readAccountPolicy,
  readResearchReceipt,
  receiptRequestHash,
  RECEIPT_SELECTOR,
} from '../dist/index.js';
import { validateBootstrapSignature } from './bootstrap-apply-core.mjs';

const gasLimit = 8000000n;
const maxFee = 2000000000n;
const rejectionAbi = parseAbi([
  'error TargetNotWhitelisted(address target,bytes4 functionSelector)',
]);
const json = (value) =>
  JSON.stringify(value, (_, entry) => (typeof entry === 'bigint' ? entry.toString() : entry), 2);

function diagnosticBinding(input) {
  return keccak256(
    toHex(
      JSON.stringify({
        requestId: input.requestId,
        account: input.account.toLowerCase(),
        policyDigest: accountPolicyDigest(input.requestId, input.policy),
        resultHash: input.resultHash.toLowerCase(),
        maxFeePerGas: input.maxFeePerGas.toString(),
        purpose: 'intentional-forbidden-target-proof-v1',
      }),
    ),
  );
}

async function verifyJournalIntent(input, entry) {
  const call = decodeFunctionData({ abi: basicAccountAbi, data: entry.intent.data });
  assert.equal(call.functionName, 'requestAndApproveExecution');
  const meta = call.args[0];
  const params = encodeAbiParameters(
    [{ type: 'bytes32' }, { type: 'bytes32' }],
    [receiptRequestHash(input.requestId), input.resultHash],
  );
  const tx = meta.txRecord.params;
  assert(isAddressEqual(tx.requester, input.policy.executor));
  assert(isAddressEqual(tx.target, input.policy.operator));
  assert.equal(tx.value, 0n);
  assert.equal(tx.gasLimit, 5000000n);
  assert.equal(tx.operationType, keccak256(toHex('LEASH_RECEIPT')));
  assert.equal(tx.executionSelector, RECEIPT_SELECTOR);
  assert.equal(tx.executionParams, params);
  assert.equal(meta.data, RECEIPT_SELECTOR + params.slice(2));
  assert.equal(meta.params.chainId, 11155111n);
  assert(isAddressEqual(meta.params.signer, input.policy.executor));
  assert(isAddressEqual(meta.params.handlerContract, input.account));
  assert.equal(
    meta.params.handlerSelector,
    GUARD_CONTROLLER_FUNCTION_SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR,
  );
  assert.equal(meta.params.action, 3);
  assert.equal(meta.params.maxGasPrice, input.maxFeePerGas);
  assert.equal(meta.params.deadline.toString(), entry.deadline);
  assert.equal(meta.txRecord.payment.recipient, zeroAddress);
  assert.equal(meta.txRecord.payment.nativeTokenAmount, 0n);
  assert.equal(meta.txRecord.payment.erc20TokenAddress, zeroAddress);
  assert.equal(meta.txRecord.payment.erc20TokenAmount, 0n);
  const guard = new GuardController(
    input.client,
    undefined,
    input.account,
    sepolia,
    input.policy.executor,
  );
  const typedData = buildMetaTxTypedData(
    meta,
    input.account,
    11155111,
    await guard.protocolVersion(),
  );
  assert.equal(hashTypedData(typedData), entry.typedDataDigest);
  assert.equal(meta.message, entry.typedDataDigest);
  assert(
    isAddressEqual(
      await recoverTypedDataAddress({ ...typedData, signature: meta.signature }),
      input.policy.executor,
    ),
  );
}

async function verifyCurrent(input) {
  const { client, account, requestId, policy, resultHash } = input;
  assert.equal(await client.getChainId(), 11155111);
  assert(input.maxFeePerGas > 0n && input.maxFeePerGas <= maxFee);
  assert.equal((await readAccountPolicy(client, account, policy, requestId)).result, 'verified');
  assert.equal(
    (
      await readResearchReceipt({
        client,
        account,
        requestId,
        receipt: policy.receipt,
        expectedResultHash: resultHash,
      })
    ).result,
    'verified',
  );
  assert(
    !isAddressEqual(policy.operator, account) && !isAddressEqual(policy.operator, policy.receipt),
  );
  const code = await client.getCode({ address: policy.operator });
  assert(!code || code === '0x', 'Diagnostic forbidden target must be the operator EOA');
}

/** Fresh valid nonce/transaction ID first; the only intentional policy violation is its target. */
export async function prepareRejection(input) {
  await verifyCurrent(input);
  const { client, account, requestId, policy, resultHash } = input;
  const guard = new GuardController(client, undefined, account, sepolia, policy.executor);
  const handler = GUARD_CONTROLLER_FUNCTION_SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR;
  const signingDeadline = BigInt(Math.floor(Date.now() / 1000)) + 300n;
  const auth = await guard.createMetaTxParams(
    account,
    handler,
    TxAction.SIGN_META_REQUEST_AND_APPROVE,
    await metaTxDeadlineFor(client, 300),
    input.maxFeePerGas,
    policy.executor,
  );
  if (auth.deadline > signingDeadline) auth.deadline = signingDeadline;
  const params = encodeAbiParameters(
    [{ type: 'bytes32' }, { type: 'bytes32' }],
    [receiptRequestHash(requestId), resultHash],
  );
  const meta = await guard.generateUnsignedMetaTransactionForNew(
    policy.executor,
    policy.receipt,
    0n,
    5000000n,
    keccak256(toHex('LEASH_RECEIPT')),
    RECEIPT_SELECTOR,
    params,
    auth,
  );
  assert(isAddressEqual(meta.txRecord.params.target, policy.receipt));
  assert.equal(meta.txRecord.params.executionSelector, RECEIPT_SELECTOR);
  assert.equal(meta.txRecord.params.executionParams, params);
  assert.equal(meta.txRecord.params.value, 0n);
  assert(isAddressEqual(meta.params.signer, policy.executor));
  assert(isAddressEqual(meta.txRecord.params.requester, policy.executor));
  assert(isAddressEqual(meta.params.handlerContract, account));
  assert.equal(meta.params.handlerSelector, handler);
  assert.equal(meta.params.chainId, 11155111n);
  assert.equal(meta.params.action, 3);
  assert.equal(meta.txRecord.payment.recipient, zeroAddress);
  assert.equal(meta.txRecord.payment.nativeTokenAmount, 0n);
  assert.equal(meta.txRecord.payment.erc20TokenAmount, 0n);
  meta.txRecord.params.target = policy.operator;
  const version = await guard.protocolVersion();
  const typedData = buildMetaTxTypedData(meta, account, 11155111, version);
  meta.message = hashTypedData(typedData);
  return {
    binding: diagnosticBinding(input),
    meta,
    version,
    typedData,
    typedDataDigest: meta.message,
    expectedError: {
      name: 'TargetNotWhitelisted',
      target: policy.operator,
      selector: RECEIPT_SELECTOR,
    },
    maximumFeeWei: gasLimit * input.maxFeePerGas,
  };
}

function errorPayloads(error) {
  const found = [];
  for (let current = error, depth = 0; current && depth < 12; current = current.cause, depth++) {
    if (typeof current.data === 'string' && /^0x[0-9a-f]+$/i.test(current.data))
      found.push(current.data);
    if (typeof current.data?.data === 'string') found.push(current.data.data);
  }
  return found;
}

/** Reject unknown/missing revert data: a nonce, signature, receipt or deadline error is not this proof. */
export async function requireWhitelistRejection(
  client,
  { account, broadcaster, data, target, blockNumber },
) {
  try {
    await client.call({
      account: broadcaster,
      to: account,
      data,
      value: 0n,
      gas: gasLimit,
      ...(blockNumber === undefined ? {} : { blockNumber }),
    });
  } catch (error) {
    for (const payload of errorPayloads(error)) {
      try {
        const decoded = decodeErrorResult({ abi: rejectionAbi, data: payload });
        if (
          decoded.errorName === 'TargetNotWhitelisted' &&
          isAddressEqual(decoded.args[0], target) &&
          decoded.args[1] === RECEIPT_SELECTOR
        )
          return;
      } catch {
        /* Only exact decoded policy rejection can qualify. */
      }
    }
    // eslint-disable-next-line preserve-caught-error -- Provider errors can contain private RPC details.
    throw Error('Expected Bloxchain whitelist rejection was not established');
  }
  throw Error('Forbidden action unexpectedly simulated successfully');
}

/** Caller supplies the explicit diagnostic signer and durable journal; zero-value Sepolia only. */
export async function proveRejection(input) {
  const { client, account, policy, journal, wallet, signExecutor } = input;
  assert.equal(input.broadcast, true);
  await verifyCurrent(input);
  assert(isAddressEqual(wallet.account.address, policy.broadcaster));
  assert.equal(await wallet.getChainId(), 11155111);
  const binding = diagnosticBinding(input);
  let entry = await journal.read();
  if (!entry) {
    const prepared = await prepareRejection(input);
    const signature = await signExecutor(prepared.typedData);
    assert(
      isAddressEqual(
        await recoverTypedDataAddress({ ...prepared.typedData, signature }),
        policy.executor,
      ),
    );
    assert(prepared.meta.params.deadline > BigInt(Math.floor(Date.now() / 1000)));
    prepared.meta.signature = signature;
    const data = encodeFunctionData({
      abi: basicAccountAbi,
      functionName: 'requestAndApproveExecution',
      args: [prepared.meta],
    });
    await verifyCurrent(input);
    await requireWhitelistRejection(client, {
      account,
      broadcaster: policy.broadcaster,
      data,
      target: policy.operator,
    });
    const pending = await client.getTransactionCount({
      address: policy.broadcaster,
      blockTag: 'pending',
    });
    assert.equal(await client.getTransactionCount({ address: policy.broadcaster }), pending);
    // Gas is explicit because rejection is intentional; no successful estimate is substituted.
    const tx = await wallet.prepareTransactionRequest({
      account: wallet.account,
      chain: sepolia,
      to: account,
      data,
      value: 0n,
      nonce: pending,
      gas: gasLimit,
    });
    assert.equal(tx.type, 'eip1559');
    assert(tx.maxFeePerGas > 0n && tx.maxFeePerGas <= input.maxFeePerGas);
    assert(
      (await client.getBalance({ address: policy.broadcaster })) >= gasLimit * tx.maxFeePerGas,
    );
    const intent = {
      from: policy.broadcaster,
      to: account,
      data,
      value: '0',
      nonce: pending,
      proposed_gas_limit: gasLimit.toString(),
      max_fee_per_gas_wei: tx.maxFeePerGas.toString(),
    };
    const serialized = await wallet.signTransaction(tx);
    await validateBootstrapSignature(serialized, intent);
    entry = {
      binding,
      intent,
      serialized,
      hash: keccak256(serialized),
      typedDataDigest: prepared.typedDataDigest,
      deadline: prepared.meta.params.deadline.toString(),
    };
    await journal.save(entry);
  }
  assert.equal(entry.binding, binding);
  assert.equal(entry.hash, keccak256(entry.serialized));
  assert(
    isAddressEqual(entry.intent.from, policy.broadcaster) &&
      isAddressEqual(entry.intent.to, account),
  );
  assert.equal(entry.intent.value, '0');
  assert.equal(entry.intent.proposed_gas_limit, gasLimit.toString());
  assert(BigInt(entry.intent.max_fee_per_gas_wei) <= input.maxFeePerGas);
  await validateBootstrapSignature(entry.serialized, entry.intent);
  await verifyJournalIntent(input, entry);
  let receipt = await client.getTransactionReceipt({ hash: entry.hash }).catch(() => undefined);
  if (!receipt) {
    const known = await client.getTransaction({ hash: entry.hash }).catch(() => undefined);
    if (!known) {
      assert(BigInt(entry.deadline) > BigInt(Math.floor(Date.now() / 1000)));
      assert.equal(
        await client.getTransactionCount({ address: policy.broadcaster, blockTag: 'pending' }),
        entry.intent.nonce,
      );
      await requireWhitelistRejection(client, {
        account,
        broadcaster: policy.broadcaster,
        data: entry.intent.data,
        target: policy.operator,
      });
      // Wallet review can outlive the original observation or the organizer's authorization.
      await verifyCurrent(input);
      assert(BigInt(entry.deadline) > BigInt(Math.floor(Date.now() / 1000)));
      assert.equal(
        await client.sendRawTransaction({ serializedTransaction: entry.serialized }),
        entry.hash,
      );
    }
  }
  receipt = await client.waitForTransactionReceipt({
    hash: entry.hash,
    confirmations: 2,
    timeout: 120000,
  });
  assert.equal(receipt.transactionHash, entry.hash, 'Diagnostic transaction was replaced');
  assert.equal(receipt.status, 'reverted', 'Expected a mined policy rejection');
  const mined = await client.getTransaction({ hash: entry.hash });
  const signed = parseTransaction(entry.serialized);
  assert.equal(mined.hash, entry.hash);
  assert.equal(mined.blockHash, receipt.blockHash);
  assert.equal(mined.blockNumber, receipt.blockNumber);
  assert.equal(mined.chainId, 11155111);
  assert.equal(mined.type, 'eip1559');
  assert(isAddressEqual(mined.from, policy.broadcaster) && isAddressEqual(mined.to, account));
  assert.equal(mined.nonce, entry.intent.nonce);
  assert.equal(mined.input, entry.intent.data);
  assert.equal(mined.value, 0n);
  assert.equal(mined.gas, signed.gas);
  assert.equal(mined.maxFeePerGas, signed.maxFeePerGas);
  assert.equal(mined.maxPriorityFeePerGas, signed.maxPriorityFeePerGas);
  assert(receipt.gasUsed <= gasLimit && receipt.effectiveGasPrice <= input.maxFeePerGas);
  await requireWhitelistRejection(client, {
    account,
    broadcaster: policy.broadcaster,
    data: entry.intent.data,
    target: policy.operator,
    blockNumber: receipt.blockNumber,
  });
  assert.equal(
    (await client.getBlock({ blockNumber: receipt.blockNumber })).hash,
    receipt.blockHash,
  );
  await verifyCurrent(input);
  return {
    scope: 'public_policy_rejection',
    result: 'verified',
    request_id: input.requestId,
    chain_id: 11155111,
    account,
    executor: policy.executor,
    broadcaster: policy.broadcaster,
    allowed_receipt: policy.receipt,
    forbidden_target: policy.operator,
    selector: RECEIPT_SELECTOR,
    decoded_error: 'TargetNotWhitelisted',
    transaction_hash: entry.hash,
    block_number: receipt.blockNumber.toString(),
    block_hash: receipt.blockHash,
    value_wei: '0',
    gas_used: receipt.gasUsed.toString(),
    effective_gas_price_wei: receipt.effectiveGasPrice.toString(),
    fee_paid_wei: (receipt.gasUsed * receipt.effectiveGasPrice).toString(),
    existing_receipt_hash: input.resultHash,
    typed_data_digest: entry.typedDataDigest,
  };
}

async function run() {
  const [inputFile, journalDirectoryArg, outputFile, mode, ...extra] = process.argv.slice(2);
  assert(
    inputFile &&
      journalDirectoryArg &&
      outputFile &&
      !extra.length &&
      ['--prepare', '--broadcast'].includes(mode),
  );
  const config = JSON.parse(await readFile(resolve(inputFile), 'utf8'));
  const client = createIdentityClient(
    process.env.LEASH_SEPOLIA_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com',
  );
  const input = {
    client,
    requestId: config.request_id,
    account: config.account,
    policy: config.policy,
    resultHash: config.result_hash,
    maxFeePerGas: BigInt(process.env.LEASH_MAX_FEE_WEI ?? '2000000000'),
  };
  let result;
  if (mode === '--prepare') {
    const prepared = await prepareRejection(input);
    result = {
      scope: 'unsigned_negative_test_proposal',
      signature_created: false,
      transaction_sent: false,
      ...prepared,
    };
  } else {
    const walletUrl = new URL(process.env.LEASH_WALLET_RPC);
    assert.equal(walletUrl.protocol, 'http:');
    assert.equal(walletUrl.hostname, '127.0.0.1');
    assert(!walletUrl.username && !walletUrl.password && !walletUrl.search && !walletUrl.hash);
    const transport = http(walletUrl.toString(), { retryCount: 0, timeout: 100000 });
    const wallet = createWalletClient({
      account: input.policy.broadcaster,
      chain: sepolia,
      transport,
    });
    const executor = createWalletClient({
      account: input.policy.executor,
      chain: sepolia,
      transport,
    });
    const directory = resolve(journalDirectoryArg);
    const repo = fileURLToPath(new URL('../../../', import.meta.url));
    const location = relative(repo, directory);
    assert(
      location.startsWith('..' + sep) || isAbsolute(location),
      'Private diagnostic journal must stay outside repository',
    );
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const lockPath = join(directory, 'rejection.lock');
    const lock = await open(lockPath, 'wx', 0o600);
    try {
      const journalPath = join(directory, 'rejection-signed.json');
      const journal = {
        read: async () => {
          try {
            return JSON.parse(await readFile(journalPath, 'utf8'));
          } catch (error) {
            if (error.code === 'ENOENT') return undefined;
            throw error;
          }
        },
        save: async (entry) => {
          const file = await open(journalPath, 'wx', 0o600);
          try {
            await file.writeFile(json(entry));
            await file.sync();
          } finally {
            await file.close();
          }
        },
      };
      result = await proveRejection({
        ...input,
        wallet,
        signExecutor: (typed) => executor.signTypedData(typed),
        journal,
        broadcast: true,
      });
    } finally {
      await lock.close();
      await unlink(lockPath);
    }
  }
  const output = await open(resolve(outputFile), 'wx', 0o600);
  try {
    await output.writeFile(json(result) + '\n');
    await output.sync();
  } finally {
    await output.close();
  }
  process.stdout.write(
    JSON.stringify({
      result: result.result ?? 'prepared_unsigned',
      output: resolve(outputFile),
      transaction_hash: result.transaction_hash ?? null,
    }) + '\n',
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  run().catch(() => {
    process.stderr.write(
      'Policy rejection proof stopped. Review the exact diagnostic approval, current policy/receipt, named revert and private journal before retrying. No unrelated revert is accepted as policy evidence.\n',
    );
    process.exitCode = 1;
  });
