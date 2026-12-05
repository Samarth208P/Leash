/** Parent-wallet bootstrap only. Private key arrives on stdin and never enters arguments, env or disk. */
import { readFile } from 'node:fs/promises';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { homedir } from 'node:os';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { privateKeyToAccount } from 'viem/accounts';
import { createIdentityClient } from '../dist/index.js';
import {
  applyValidatedBootstrap,
  bootstrapPlanHash,
  validateBootstrapPlan,
  verifyBootstrapStep,
  verifyBootstrapInitialState,
  verifyBootstrapLiveAuthority,
} from './bootstrap-apply-core.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
try {
  const [planFile, requestId, expectedHash, journalPath, mode, ...extra] = process.argv.slice(2);
  if (
    !planFile ||
    !requestId ||
    !expectedHash ||
    !journalPath ||
    !['--check', '--broadcast'].includes(mode) ||
    extra.length
  )
    throw Error('arguments');
  const loadJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
  const [plan, manifest, reviewed, artifact, source] = await Promise.all([
    loadJson(resolve(planFile)),
    loadJson(resolve(root, 'docs/deployments/onleash-operations-proposed.json')),
    loadJson(resolve(root, 'packages/identity/bootstrap-proposal.json')),
    loadJson(resolve(root, 'contracts/out/ResearchReceipt.sol/ResearchReceipt.json')),
    readFile(resolve(root, 'contracts/src/ResearchReceipt.sol'), 'utf8'),
  ]);
  const validated = validateBootstrapPlan({
    plan,
    requestId,
    expectedHash,
    manifest,
    artifact,
    source,
    reviewed,
  });
  const journalDirectory = resolve(journalPath);
  const inside = relative(root, journalDirectory);
  if (!inside.startsWith('..' + sep) && !isAbsolute(inside))
    throw Error('Private journal must be outside repository');
  if (mode === '--check') {
    process.stdout.write(
      JSON.stringify({
        status: 'validated_unsigned_plan',
        plan_hash: bootstrapPlanHash(plan),
        maximum_outflow_wei: validated.maximum.toString(),
        steps: plan.transactions.map((tx) => tx.step),
      }) + '\n',
    );
  } else {
    let input = '';
    for await (const chunk of process.stdin) {
      input += chunk.toString();
      if (input.length > 128) throw Error('Invalid stdin');
    }
    const key = input.trim();
    if (!/^0x[0-9a-fA-F]{64}$/.test(key)) throw Error('Invalid stdin');
    const account = privateKeyToAccount(key);
    input = '';
    const client = createIdentityClient(
      process.env.LEASH_SEPOLIA_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com',
    );
    const result = await applyValidatedBootstrap({
      validated,
      client,
      account,
      journalDirectory,
      lockDirectory: resolve(homedir(), '.leash', 'bootstrap-locks'),
      broadcast: true,
      beforeStart: (current) => verifyBootstrapInitialState(client, current),
      beforeSign: () => verifyBootstrapLiveAuthority(client),
      afterStep: (tx, receipt, current) => verifyBootstrapStep(client, tx, receipt, current),
      onProgress: (step) =>
        process.stdout.write(JSON.stringify({ status: 'step_verified', ...step }) + '\n'),
    });
    process.stdout.write(JSON.stringify(result) + '\n');
  }
} catch {
  process.stderr.write(
    'Bootstrap stopped safely. Check the reviewed public plan, nonce, balances, fee cap and private journal; reconcile any recorded transaction hashes before retrying. No key or provider error is included.\n',
  );
  process.exitCode = 1;
}
