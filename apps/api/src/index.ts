import { createResultSigner } from '@leash/identity';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { connectDatabase } from './database.js';
import { runOnce } from './worker.js';
import { deliverOnce } from './outbox.js';
import { adapters } from './integrations.js';

const config = await loadConfig();
const sql = connectDatabase(config.DATABASE_URL);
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
let busy = false;
let tick: Promise<void> = Promise.resolve();
const interval = setInterval(() => {
  if (busy || closing) return;
  busy = true;
  tick = (async () => {
    try {
      await runOnce(sql, adapters, signer);
      await deliverOnce(sql);
    } catch {
      app.log.error('Background operation failed; durable lease will permit recovery');
    } finally {
      busy = false;
    }
  })();
}, 500);
async function close() {
  if (closing) return;
  closing = true;
  clearInterval(interval);
  await app.close();
  await tick;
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
} catch {
  app.log.error('Startup failed; verify configuration and run db:migrate');
  await close();
  process.exitCode = 1;
}
