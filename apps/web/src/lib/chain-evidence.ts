/**
 * Public Sepolia evidence for the qualified-agent run, read from the committed deployment
 * record. Nothing here is fetched or inferred: each value was observed and recorded when the
 * run happened, and every transaction links to a public explorer so it can be checked.
 */
import live from '../../../../docs/deployments/onleash-qualified-agent.json';
import rejection from '../../../../docs/deployments/onleash-policy-rejection.json';

export const EXPLORER = 'https://sepolia.etherscan.io';
export const txUrl = (hash: string) => `${EXPLORER}/tx/${hash}`;
export const addressUrl = (address: string) => `${EXPLORER}/address/${address}`;
export const blockUrl = (block: string) => `${EXPLORER}/block/${block}`;

const HASH = /^0x[0-9a-fA-F]{64}$/;
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const SEPOLIA_BLOCK = /^eip155:11155111:(\d+)$/;

/** Turns one evidence reference into an explorer link when it names a Sepolia object. */
export function evidenceLink(kind: string, ref: string): string | undefined {
  if (kind === 'transaction' && HASH.test(ref)) return txUrl(ref);
  if (kind === 'block') {
    const block = SEPOLIA_BLOCK.exec(ref)?.[1];
    if (block) return blockUrl(block);
  }
  if (ADDRESS.test(ref)) return addressUrl(ref);
  return undefined;
}

export type AllowedOutcome = {
  hash: string;
  block: string;
  feeWei: string;
  account: string;
  receipt: string;
  innerExecution: string;
  resultHash: string;
};

/**
 * The public policy rejection, from `docs/deployments/onleash-policy-rejection.json`. That file
 * says `not_run` until `packages/identity/scripts/publish-rejection.mjs` writes the mined
 * transaction, after rechecking it on Sepolia.
 */
export type RejectedOutcome = {
  transaction_hash: string;
  block_number: string;
  decoded_error: string;
  forbidden_target: string;
  fee_paid_wei: string;
};

export type ChainEvidence = {
  requestId: string;
  network: string;
  ensName: string;
  erc8004: { registry: string; tokenId: string };
  account: string;
  roles: { label: string; address: string }[];
  repository: string;
  commit: string;
  admittedAt: string;
  allowed: AllowedOutcome;
  rejected: RejectedOutcome | null;
  setup: { step: string; hash: string }[];
};

const STEPS: Record<string, string> = {
  account: 'Governed account created',
  'policy:guard': 'Account policy: allowed target',
  'policy:roles': 'Account policy: agent roles',
  erc8004: 'ERC-8004 identity registered',
  'ens-register': 'ENS name registered',
  'receipt:authorize': 'Receipt contract authorizes the account',
  'receipt:submit': 'Research receipt submitted',
};
function step(operation: string): string {
  const key = operation.split(':').slice(1).join(':');
  if (STEPS[key]) return STEPS[key];
  if (key.startsWith('ens-text:')) return `ENS record: ${key.slice(9).split('[')[0]}`;
  return key;
}

const ROLES: [keyof typeof live.roles, string][] = [
  ['operator', 'Operator (administers the account)'],
  ['executor', 'Agent executor (restricted)'],
  ['broadcaster', 'Broadcaster'],
  ['recovery', 'Recovery'],
];

const DIGITS = /^(0|[1-9][0-9]*)$/;
const field = (record: Record<string, unknown>, key: string, pattern: RegExp): string => {
  const value = record[key];
  if (typeof value !== 'string' || !pattern.test(value))
    throw new Error(`The rejection record has an invalid ${key}`);
  return value;
};

/**
 * Reads the published rejection record. `not_run` gives null; a mined rejection must be for the
 * same request and account and carry well-formed values, or the build fails.
 */
export function parseRejection(
  input: unknown,
  requestId: string,
  account: string,
): RejectedOutcome | null {
  const record = (input ?? {}) as Record<string, unknown>;
  if (record.status === 'not_run') return null;
  if (record.status !== 'mined_rejection') throw new Error('Unknown rejection record status');
  if (record.chain_id !== 11155111 || record.request_id !== requestId)
    throw new Error('The rejection record is for a different request');
  if (field(record, 'account', ADDRESS).toLowerCase() !== account.toLowerCase())
    throw new Error('The rejection record is for a different account');
  if (record.decoded_error !== 'TargetNotWhitelisted')
    throw new Error('The rejection record is not a whitelist rejection');
  return {
    transaction_hash: field(record, 'transaction_hash', HASH),
    block_number: field(record, 'block_number', DIGITS),
    decoded_error: 'TargetNotWhitelisted',
    forbidden_target: field(record, 'forbidden_target', ADDRESS),
    fee_paid_wei: field(record, 'fee_paid_wei', DIGITS),
  };
}

function build(): ChainEvidence {
  const submit = live.transactions.find((t) => t.operation_id.endsWith(':receipt:submit'));
  if (!submit || submit.receipt.status !== 'success')
    throw new Error('The deployment record has no successful receipt submission');
  return {
    requestId: live.request_id,
    network: 'Sepolia',
    ensName: live.ens_name,
    erc8004: { registry: live.erc8004.registry, tokenId: String(live.erc8004.token_id) },
    account: live.governed_account,
    roles: ROLES.map(([key, label]) => ({ label, address: live.roles[key] })),
    repository: live.repository,
    commit: live.research_commit,
    admittedAt: live.webhook.created_at,
    allowed: {
      hash: submit.transaction_hash,
      block: submit.receipt.block_number,
      feeWei: submit.receipt.fee_wei,
      account: live.governed_account,
      receipt: live.receipt.address,
      innerExecution: live.receipt.inner_execution,
      resultHash: live.receipt.result_hash,
    },
    rejected: parseRejection(rejection, live.request_id, live.governed_account),
    setup: live.transactions
      .filter((t) => t !== submit && t.receipt.status === 'success')
      .map((t) => ({ step: step(t.operation_id), hash: t.transaction_hash })),
  };
}

export const chainEvidence: ChainEvidence = build();

/**
 * Formats a wei amount as test ETH, to three significant digits. Fees under 0.0001 ETH are shown
 * in gwei, which reads better than a long run of zeros.
 */
export function testEth(wei: string): string {
  const amount = BigInt(wei);
  const gwei = amount < 10n ** 14n;
  const value = Number(amount) / (gwei ? 1e9 : 1e18);
  const text = value.toLocaleString('en-US', {
    maximumSignificantDigits: 3,
    maximumFractionDigits: 18,
  });
  return gwei ? `${text} gwei of test ETH` : `${text} test ETH`;
}

export const short = (value: string) => `${value.slice(0, 6)}…${value.slice(-4)}`;
