import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const rpc = 'https://ethereum-sepolia-rpc.publicnode.com';
let pinned;
async function forkBlock() {
  if (process.env.LEASH_FORK_BLOCK) {
    if (!/^[1-9]\d*$/.test(process.env.LEASH_FORK_BLOCK))
      throw Error('Expected a decimal fork block');
    return process.env.LEASH_FORK_BLOCK;
  }
  const response = await globalThis.fetch(rpc, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    redirect: 'error',
    signal: globalThis.AbortSignal.timeout(10000),
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }),
  });
  const data = await response.json();
  if (!response.ok || !/^0x[0-9a-f]+$/i.test(data.result ?? ''))
    throw Error('Cannot pin a Sepolia fork block');
  return (BigInt(data.result) - 2n).toString();
}
export async function simulateFork(params = {}) {
  const block = await (pinned ??= forkBlock());

  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([key]) =>
      [
        'PATH',
        'HOME',
        'USERPROFILE',
        'APPDATA',
        'LOCALAPPDATA',
        'SYSTEMROOT',
        'TEMP',
        'TMP',
        'TMPDIR',
        'PATHEXT',
        'COMSPEC',
        'WINDIR',
        'SSL_CERT_FILE',
        'SSL_CERT_DIR',
        'SVM_HOME',
      ].includes(key.toUpperCase()),
    ),
  );
  const env = { ...inherited, ...params, FOUNDRY_PROFILE: 'fork-demo' };
  const result = spawnSync(
    'forge',
    [
      'test',
      '--match-contract',
      'LocalIdentityAccount',
      '--match-test',
      'testLocalIdentityAccount',
      '--fork-url',
      rpc,
      '--fork-block-number',
      block,
      '--gas-limit',
      '200000000',
      '-vv',
    ],
    { cwd, env, windowsHide: true, encoding: 'utf8', timeout: 180000 },
  );
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(
      'Local fork simulation failed. Check Forge 1.10.1 and public RPC availability.',
    );
  assert.match(
    result.stdout,
    /\[PASS\] testLocalIdentityAccount\(/,
    'The fork test must actually run',
  );
  return `Fork block: ${block}\n` + result.stdout;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
  process.stdout.write(await simulateFork());
