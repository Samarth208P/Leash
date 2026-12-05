import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectDatabase, migrate } from '../src/database.js';
import { createHostedApp } from '../src/hosted.js';

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)('hosted HTTP startup with real PostgreSQL', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('serves authenticated boundaries without starting workers and rejects a stale ledger', async () => {
    const schema = 'test_' + randomUUID().replaceAll('-', '');
    const admin = connectDatabase(url!);
    const sql = connectDatabase(url!, schema);
    try {
      await admin`CREATE SCHEMA ${admin(schema)}`;
      await migrate(sql);
      vi.stubEnv('DATABASE_URL', url!);
      vi.stubEnv('DATABASE_SCHEMA', schema);
      vi.stubEnv('LEASH_SIGNING_KEY_FILE', '');
      vi.stubEnv(
        'LEASH_SIGNING_KEY',
        generateKeyPairSync('ed25519')
          .privateKey.export({ format: 'pem', type: 'pkcs8' })
          .toString(),
      );
      vi.stubEnv('LEASH_SETUP_SECRET', 's'.repeat(32));
      vi.stubEnv('PUBLIC_API_URL', 'https://api.example');
      const app = await createHostedApp();
      try {
        expect((await app.inject('/ready')).statusCode).toBe(200);
        expect((await app.inject('/v1/agent-requests')).statusCode).toBe(401);
        expect((await app.inject('/v1/platform/agents')).statusCode).toBe(401);
        expect((await app.inject('/.well-known/leash-keys')).json().keys).toHaveLength(1);
      } finally {
        await app.close();
      }
      await sql`DELETE FROM leash_migrations WHERE version = 3`;
      await expect(createHostedApp()).rejects.toThrow();
    } finally {
      await sql.end();
      await admin`DROP SCHEMA IF EXISTS ${admin(schema)} CASCADE`;
      await admin.end();
    }
    // Startup has its own five-second deadline; leave room for migration and cleanup as well.
  }, 15_000);
});
