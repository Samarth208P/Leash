/* global document, innerWidth */
import process from 'node:process';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { generateKeyPairSync, randomUUID, randomBytes } from 'node:crypto';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';
import { connectDatabase, createOrganization, migrate } from '../../api/dist/database.js';
const url = new URL(process.env.TEST_DATABASE_URL ?? '');
assert.ok(
  ['localhost', '127.0.0.1'].includes(url.hostname),
  'Use a local disposable test database server',
);
const admin = connectDatabase(url.href),
  db = 'scout_' + randomUUID().replaceAll('-', ''),
  dir = await mkdtemp(join(tmpdir(), 'scout-web-'));
let sql,
  browser,
  created = false;
const processes = [];
const web = fileURLToPath(new URL('../', import.meta.url)),
  apiOrigin = 'http://127.0.0.1:3192',
  origin = 'http://127.0.0.1:3190';
function start(args, cwd, env) {
  const child = spawn(process.execPath, args, {
    cwd,
    windowsHide: true,
    stdio: 'ignore',
    env: { ...process.env, ...env },
  });
  processes.push(child);
  return child;
}
async function ready(url, child) {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw Error('Server exited');
    if ((await globalThis.fetch(url).catch(() => null))?.ok) return;
    await delay(150);
  }
  throw Error('Server did not start');
}
try {
  await admin`CREATE DATABASE ${admin(db)}`;
  created = true;
  url.pathname = '/' + db;
  sql = connectDatabase(url.href);
  await migrate(sql);
  const org = await createOrganization(sql, 'Frontend integration test');
  const pem = join(dir, 'sign.pem');
  await writeFile(
    pem,
    generateKeyPairSync('ed25519').privateKey.export({ format: 'pem', type: 'pkcs8' }),
    { mode: 0o600 },
  );
  const api = start([fileURLToPath(new URL('../../api/dist/index.js', import.meta.url))], web, {
    DATABASE_URL: url.href,
    DATABASE_SCHEMA: 'public',
    LEASH_SIGNING_KEY_FILE: pem,
    LEASH_SETUP_SECRET: randomBytes(32).toString('hex'),
    PUBLIC_API_URL: apiOrigin,
    HOST: '127.0.0.1',
    PORT: '3192',
  });
  await ready(apiOrigin + '/ready', api);
  const server = start(
    [
      createRequire(import.meta.url).resolve('next/dist/bin/next'),
      'start',
      '-H',
      '127.0.0.1',
      '-p',
      '3190',
    ],
    web,
    { LEASH_API_URL: apiOrigin },
  );
  await ready(origin, server);
  browser = await chromium.launch(
    process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {},
  );
  const p = await browser.newPage();
  await p.goto(origin);
  await p.getByRole('button', { name: 'Stickers' }).click();
  await p.getByRole('button', { name: 'Spark', exact: true }).click();
  await p.getByRole('link', { name: 'Create a request', exact: false }).first().click();
  await p.getByText('Workspace connection', { exact: true }).click();
  await p.getByLabel('Organization key').fill(org.api_key);
  await p.getByRole('button', { name: 'Connect workspace' }).click();
  await expect(p.locator('.bubble')).toContainText('Workspace connected');
  await p.getByLabel('Dismiss notification').click();
  await p.getByLabel('Request name').fill('Scout research');
  await p.getByLabel('GitHub repository').fill('onleash/research');
  await p.getByLabel('Deadline').fill(new Date(Date.now() + 86400000).toISOString().slice(0, 16));
  await p.getByRole('button', { name: 'Create setup invitation' }).click();
  await expect(p.getByRole('heading', { name: 'Your invitation is ready.' })).toBeVisible();
  const setup = await p.getByLabel('Private setup link').inputValue();
  await p.getByRole('link', { name: 'View request' }).click();
  await expect(p.getByRole('heading', { name: 'Scout research' })).toBeVisible();
  await p.getByRole('link', { name: 'Open evidence report' }).click();
  await p.getByRole('button', { name: 'Download result' }).click();
  await expect(p.locator('.bubble')).toContainText('has not been issued');
  await p.goto(setup);
  await expect(p.getByRole('heading', { name: 'Review your setup request.' })).toBeVisible();
  await expect(p.getByText('onleash/research', { exact: true }).first()).toBeVisible();
  await p.goto(origin + '/dashboard');
  await expect(p.getByText('Scout research')).toBeVisible();
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.getByRole('combobox').selectOption('completed');
  await expect(p.getByText('No requests match your filters.')).toBeVisible();
  api.kill();
  await new Promise((r) => api.once('exit', r));
  await p.getByRole('button', { name: 'Reload' }).click();
  await expect(p.locator('.bubble')).toContainText('Could not reach');
  await expect(p.getByRole('link', { name: 'New request' })).toBeVisible();
  globalThis.console.log(
    'Passed real organization login, creation, scoped detail/list, participant invitation, report, mobile filtering and offline bubble.',
  );
} finally {
  await browser?.close();
  for (const child of processes.reverse()) {
    if (child.exitCode === null && child.signalCode === null) {
      const exit = new Promise((r) => child.once('exit', r));
      child.kill();
      await exit;
    }
  }
  await sql?.end();
  if (created) await admin`DROP DATABASE ${admin(db)}`;
  await admin.end();
  await rm(dir, { recursive: true, force: true });
}
