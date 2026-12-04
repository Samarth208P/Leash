import { z } from 'zod';
import { createWalletClient, getAddress, http, isAddressEqual, type Address, type Hex } from 'viem';
import { sepolia } from 'viem/chains';
import {
  authorizeResearchReceipt, buildMetaTxTypedData, configureReceiptPolicy, createIdentityClient,
  createJournaledExecutor, predictGovernedAccount, provisionGovernedAccount, registerIdentity,
  submitGovernedReceipt, verifyOnleashParent, type MetaTransaction, type TransactionExecutor,
} from '@leash/identity';
import { agentRecordSchema } from '@leash/shared';
import { assertMigrationReady, jsonValue, type Database, type RequestRow } from './database.js';
import { postgresTransactionJournal } from './transaction-journal.js';
import { requireApproval } from './services/approvals.js';
import { loadChainPlan } from './services/chain-plan.js';

export function signerRpc(raw: string) {
  const u = new URL(raw);
  if (u.protocol !== 'http:' || !['127.0.0.1','[::1]'].includes(u.hostname) || u.username || u.password || u.hash || u.search)
    throw Error('Use a loopback wallet RPC on this computer');
  return u.toString();
}

const operation = z.enum(['predict','account','policy','publish','authorize','receipt']);
export async function runChainCommand(sql:Database, argv:string[], env = process.env) {
  const action = operation.parse(argv[0]);
  const requestId = z.string().uuid().parse(argv[1]);
  const config = z.object({PUBLIC_API_URL:z.string().url(),LEASH_SEPOLIA_RPC_URL:z.string().url(),
    LEASH_RECEIPT_ADDRESS:z.string().optional(), LEASH_ENS_ISSUER_ADDRESS:z.string().optional(), LEASH_ENS_WRITER_ADDRESS:z.string().optional()}).parse(env);
  const client = createIdentityClient(config.LEASH_SEPOLIA_RPC_URL);
  await assertMigrationReady(sql,AbortSignal.timeout(10000));
  const [row] = await sql<RequestRow[]>`SELECT * FROM agent_requests WHERE id=${requestId}`;
  if (!row) throw Error('Request does not exist');
  if (action === 'predict') {
    const operator = getAddress(z.string().parse(argv[2]));
    return {requestId, operator, account:await predictGovernedAccount(client,requestId,operator)};
  }
  if (argv.at(-1) !== '--broadcast') throw Error('Review the participant preview and pass --broadcast to sign on Sepolia');
  const transport = http(signerRpc(z.string().parse(env.LEASH_WALLET_RPC)),{retryCount:0});
  const wallet = (account:Address) => createWalletClient({chain:sepolia, account,transport});
  const maxGasPrice = BigInt(z.string().regex(/^[1-9]\d*$/).parse(env.LEASH_MAX_FEE_WEI));
  const plan = await loadChainPlan(sql,row,config,action === 'publish' ? 'publication' : 'account_policy');
  const check = () => requireApproval(sql,plan.scope);
  await check();
  const journal = postgresTransactionJournal(sql);
  const forSender = (sender:Address) => createJournaledExecutor({client,wallet:wallet(sender),journal,maxFeePerGas:maxGasPrice});
  const execute:TransactionExecutor = Object.assign(async (intent:Parameters<TransactionExecutor>[0])=>{
    await check();
    return forSender(intent.sender)(intent);
  }, {
    async resume(id:string,digest:Hex) {
      const [entry] = await sql<{sender:Address}[]>`SELECT sender FROM chain_transactions WHERE operation_id=${id}`;
      return entry ? forSender(entry.sender).resume(id,digest) : undefined;
    },
  });
  const predicted = await predictGovernedAccount(client,requestId,plan.scope.operator);
  if (plan.agent.governed_account && !isAddressEqual(predicted,getAddress(plan.agent.governed_account.address)))
    throw Error('Proposed account differs from the deterministic account for this request');
  if (plan.purpose === 'publication') {
    if ((await verifyOnleashParent(client)).result !== 'verified') throw Error('Parent readback failed');
    const published = await registerIdentity({client, execute,requestId,agent:plan.agent,description:plan.description,config:plan.identityConfig,approvedPublicationDigest:plan.scope.intentDigest});
    if (published.ens_binding.result !== 'verified' || published.ens_resolution.result !== 'verified') throw Error('Published identity readback failed; reconcile the journal');
    // Update only the public identity fields. Preserve wallet proofs recorded by the worker.
    const patch = {ens:published.agent.ens, registry:published.agent.registry};
    await sql`INSERT INTO agents(request_id,record) VALUES (${requestId},${sql.json(jsonValue(agentRecordSchema.parse(published.agent)))})
      ON CONFLICT(request_id) DO UPDATE SET record=agents.record || ${sql.json(jsonValue(patch))}::jsonb`;
    return {name:published.agent.ens,registry:published.agent.registry,evidence:published.ens_binding.evidence};
  }
  const input = {client, execute, requestId, policy:plan.policy, account:predicted, approvedPolicyDigest:plan.scope.intentDigest};
  const sign = (sender:Address) => async (meta:MetaTransaction,version:string) => {
    await check();
    return wallet(sender).signTypedData(buildMetaTxTypedData(meta,predicted,sepolia.id,version));
  };
  switch(action) {
    case 'account': return provisionGovernedAccount(input);
    case 'policy': return configureReceiptPolicy({...input,maxGasPrice,signConfiguration:sign(plan.policy.operator)});
    case 'authorize': return authorizeResearchReceipt({...input, organizer:getAddress(z.string().parse(env.LEASH_RECEIPT_ORGANIZER)), expiresAt:BigInt(Math.floor(row.deadline.getTime()/1000))});
    case 'receipt': return submitGovernedReceipt({...input,maxGasPrice, resultHash:z.string().regex(/^0x[0-9a-fA-F]{64}$/).parse(argv[2]) as Hex, signReceipt:sign(plan.policy.executor)});
    default: throw Error('Unexpected chain operation');
  }
}
