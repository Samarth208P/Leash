import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
export function simulateFork(params = {}) {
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
      'https://ethereum-sepolia-rpc.publicnode.com',
      '--fork-block-number',
      '12270394',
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
  return result.stdout;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
  process.stdout.write(simulateFork());
