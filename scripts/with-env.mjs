import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { loadServiceEnvironment } from './environment.mjs';

const [scope, command, ...args] = process.argv.slice(2);
const root = fileURLToPath(new URL('../', import.meta.url));
try {
  if (!scope || !['node', 'tsx', 'next'].includes(command))
    throw new Error('Usage: with-env <service-scope> <node|tsx|next> <arguments>');
  const env = await loadServiceEnvironment(scope, root, process.env);
  const require = createRequire(resolve(process.cwd(), 'package.json'));
  const entry =
    command === 'node'
      ? []
      : [require.resolve(command === 'next' ? 'next/dist/bin/next' : 'tsx/cli')];
  const child = spawn(process.execPath, [...entry, ...args], {
    cwd: process.cwd(),
    env,
    stdio: 'inherit',
    windowsHide: true,
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => child.kill(signal));
  child.once('error', () => {
    process.stderr.write('Could not start the scoped service command.\n');
    process.exitCode = 1;
  });
  child.once('exit', (code) => {
    process.exitCode = code ?? 1;
  });
} catch (error) {
  // Only loader/argument errors are shown; no configuration values are printed.
  process.stderr.write(
    `${error instanceof Error ? error.message : 'Could not load service configuration'}\n`,
  );
  process.exitCode = 1;
}
