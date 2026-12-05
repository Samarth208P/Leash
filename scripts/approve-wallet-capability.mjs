/** Call only AFTER inspecting the captured public request against the current participant approval. */
import { readFile, open, rename, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import process from 'node:process';
import { approveWalletProposal } from './wallet-rpc.mjs';

let temporary;
try {
  const [manifestPath, proposalPath, flag, ...extra] = process.argv.slice(2);
  if (!manifestPath || !proposalPath || flag !== '--approve' || extra.length)
    throw new Error('arguments');
  const target = resolve(manifestPath);
  const parseFile = async (path) => {
    const body = await readFile(path);
    if (body.length > 1048576) throw new Error('size');
    return JSON.parse(body.toString('utf8'));
  };
  const [manifest, proposal] = await Promise.all([
    parseFile(target),
    parseFile(resolve(proposalPath)),
  ]);
  const next = approveWalletProposal(manifest, proposal);
  temporary = target + '.' + randomUUID() + '.tmp';
  const file = await open(temporary, 'wx', 0o600);
  try {
    await file.writeFile(JSON.stringify(next, null, 2) + '\n');
    await file.sync();
  } finally {
    await file.close();
  }
  // Rename on the same filesystem prevents the signer from seeing a partially written manifest.
  await rename(temporary, target);
  temporary = undefined;
  process.stdout.write(
    JSON.stringify({ status: 'exact_capability_approved', ...next.approvals.at(-1) }) + '\n',
  );
} catch {
  process.stderr.write(
    'Capability approval failed; inspect the current public manifest and captured request.\n',
  );
  process.exitCode = 1;
} finally {
  if (temporary) await unlink(temporary).catch(() => {});
}
