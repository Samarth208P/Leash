import { createResultSigner } from '@leash/identity';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { connectDatabase } from './database.js';
import { runOnce } from './worker.js';
import { deliverOnce } from './outbox.js';
import { createAdapters } from './integrations.js';
import { startBackgroundWorkers } from './background.js';

const config = await loadConfig();
const adapters = createAdapters(config);
const sql = connectDatabase(config.DATABASE_URL, config.DATABASE_SCHEMA);
const app = buildApp({
  sql,
  signingKey: config.signingKey,
  setupSecret: config.LEASH_SETUP_SECRET,
  publicUrl: config.PUBLIC_API_URL,
  logger: true,
  adapters,
});
const signer = createResultSigner(config.signingKey);
let closing = false;
let workers: ReturnType<typeof startBackgroundWorkers> | undefined;
async function close() {
  if (closing) return;
  closing = true;
  // Stop claiming work before draining HTTP requests; retain the pool until both finish.
  const drained = workers?.stop();
  const results = await Promise.allSettled([app.close(), drained]);
  if (results.some((result) => result.status === 'rejected')) {
    app.log.error('HTTP or background shutdown failed');
    process.exitCode = 1;
  }
  await sql.end({ timeout: 5 });
}
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => {
    void close();
  });
try {
  const versions = await sql`SELECT version FROM leash_migrations WHERE version = 1`;
  if (!versions.length) throw new Error('Migration required');
  await app.listen({ host: config.HOST, port: config.PORT });
  if (!closing)
    workers = startBackgroundWorkers(
      {
        checks: () => runOnce(sql, adapters, signer),
        webhooks: () => deliverOnce(sql),
      },
      (task) =>
        app.log.error({ task }, 'Background operation failed; durable lease will permit recovery'),
    );
} catch {
  app.log.error('Startup failed; verify configuration and run db:migrate');
  await close();
  process.exitCode = 1;
}
