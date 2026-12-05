import { createRuntime } from './server.js';
import { loadRuntimeConfig } from './config.js';

try {
  const port = Number(process.env.PORT ?? 3003);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid listener port');
  const server = createRuntime(loadRuntimeConfig());
  server.listen(port, process.env.HOST ?? '127.0.0.1');
  for (const signal of ['SIGINT', 'SIGTERM'] as const)
    process.once(signal, () => {
      server.close();
      const timer = setTimeout(() => server.closeAllConnections(), 10000);
      timer.unref();
    });
} catch {
  console.error('Managed runtime startup failed; check runtime configuration');
  process.exitCode = 1;
}
