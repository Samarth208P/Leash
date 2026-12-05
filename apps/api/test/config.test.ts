import { generateKeyPairSync } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

const key = generateKeyPairSync('ed25519')
  .privateKey.export({ format: 'pem', type: 'pkcs8' })
  .toString();
const base = { DATABASE_URL: 'postgres://localhost/leash', LEASH_SETUP_SECRET: 's'.repeat(32) };
describe('deployment secret sources', () => {
  it('loads a literal multiline signing key without filesystem access', async () => {
    const config = await loadConfig({ ...base, LEASH_SIGNING_KEY: key });
    expect(config.signingKey).toBe(key);
  });
  it('preserves local key-file loading', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'leash-config-'));
    try {
      const path = join(dir, 'sign.pem');
      await writeFile(path, key);
      expect((await loadConfig({ ...base, LEASH_SIGNING_KEY_FILE: path })).signingKey).toBe(key);
    } finally {
      await rm(dir, { recursive: true });
    }
  });
  it('rejects missing or ambiguous signing sources', async () => {
    await expect(loadConfig(base)).rejects.toThrow('exactly one');
    await expect(
      loadConfig({ ...base, LEASH_SIGNING_KEY: key, LEASH_SIGNING_KEY_FILE: 'unused' }),
    ).rejects.toThrow('exactly one');
  });
  it('requires a complete GitHub configuration and rejects ambiguous key sources', async () => {
    const env = {
      ...base,
      LEASH_SIGNING_KEY: key,
      GITHUB_APP_ID: '123',
      GITHUB_APP_PRIVATE_KEY: key,
      LEASH_GITHUB_STATE_SECRET: 'g'.repeat(32),
    };
    expect((await loadConfig(env)).githubPrivateKey).toBe(key);
    await expect(loadConfig({ ...env, LEASH_GITHUB_STATE_SECRET: '' })).rejects.toThrow('together');
    await expect(loadConfig({ ...env, GITHUB_APP_PRIVATE_KEY_FILE: 'unused' })).rejects.toThrow(
      'only one',
    );
  });
});
