/* global document, innerWidth */
import assert from 'node:assert/strict';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { generateKeyPairSync, randomUUID, randomBytes, sign } from 'node:crypto';
import { writeFile, mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { Buffer } from 'node:buffer';
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { chromium, expect } from '@playwright/test';
import { connectDatabase, createOrganization, migrate } from '../../api/dist/database.js';

const url = new URL(process.env.TEST_DATABASE_URL ?? '');
assert.ok(
  ['localhost', '127.0.0.1'].includes(url.hostname),
  'Use disposable local PostgreSQL only',
);
const admin = connectDatabase(url.href),
  db = 'platform_' + randomUUID().replaceAll('-', ''),
  dir = await mkdtemp(join(tmpdir(), 'leash-platform-'));
const apiOrigin = 'http://127.0.0.1:3292',
  webOrigin = 'http://127.0.0.1:3290',
  portalOrigin = 'http://127.0.0.1:3291';
const processes = [];
let sql,
  browser,
  created = false;
const web = fileURLToPath(new URL('../', import.meta.url)),
  portal = fileURLToPath(new URL('../../sample-portal/', import.meta.url));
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
    await delay(200);
  }
  throw Error('Server unavailable');
}
try {
  await admin`CREATE DATABASE ${admin(db)}`;
  created = true;
  url.pathname = '/' + db;
  sql = connectDatabase(url.href);
  await migrate(sql);
  const org = await createOrganization(sql, 'Open research hackathon'),
    pem = join(dir, 'sign.pem');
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
    PORT: '3292',
  });
  await ready(apiOrigin + '/ready', api);
  const eventInput = {
    name: 'Open research sprint',
    description:
      'Read the event brief and submit a repository analysis. Access ends with the sprint.',
    kind: 'hackathon',
    resource: 'hackathon:research',
    expires_at: new Date(Date.now() + 86400000).toISOString(),
    redirect_uri: portalOrigin + '/connect/callback',
    roles: [{ name: 'Researcher', permissions: ['tasks:read'], max_calls: 2 }],
  };
  const eventResponse = await globalThis.fetch(apiOrigin + '/v1/platform/events', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + org.api_key, 'content-type': 'application/json' },
    body: JSON.stringify(eventInput),
  });
  assert.equal(eventResponse.status, 201);
  const event = await eventResponse.json();
  const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
  const webServer = start([next, 'start', '-H', '127.0.0.1', '-p', '3290'], web, {
    LEASH_API_URL: apiOrigin,
  });
  const portalServer = start([next, 'start', '-H', '127.0.0.1', '-p', '3291'], portal, {
    LEASH_API_URL: apiOrigin,
    LEASH_WEB_URL: webOrigin,
    LEASH_PORTAL_URL: portalOrigin,
    LEASH_ORGANIZATION_KEY: org.api_key,
    LEASH_EVENT_ID: event.id,
    LEASH_EVENT_ROLE: 'Researcher',
    LEASH_EVENT_RESOURCE: event.resource,
    LEASH_EVENT_ACTION: 'tasks:read',
  });
  await Promise.all([ready(webOrigin, webServer), ready(portalOrigin + '/connect', portalServer)]);
  browser = await chromium.launch(
    process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {},
  );
  const context = await browser.newContext(),
    p = await context.newPage(),
    operator = privateKeyToAccount(generatePrivateKey());
  await context.exposeFunction('signOwnerMessage', async (raw) =>
    operator.signMessage({ message: { raw } }),
  );
  await context.addInitScript((address) => {
    globalThis.ethereum = {
      isMetaMask: true,
      on() {},
      removeListener() {},
      request: async ({ method, params }) => {
        if (method === 'eth_accounts' || method === 'eth_requestAccounts') return [address];
        if (method === 'eth_chainId') return '0xaa36a7';
        if (method === 'personal_sign') return globalThis.signOwnerMessage(params[0]);
        if (method === 'wallet_requestPermissions' || method === 'wallet_getPermissions') return [];
        throw Error('Unsupported test wallet method');
      },
    };
  }, operator.address);
  await p.goto(webOrigin + '/platform');
  await expect(p.getByRole('heading', { name: 'Your agents, your authority.' })).toBeVisible();
  if (!(await p.getByRole('button', { name: 'Sign in with wallet', exact: true }).isVisible())) {
    await p.getByRole('button', { name: 'Connect wallet', exact: true }).click();
    await p.getByRole('button', { name: 'Browser Wallet', exact: false }).click();
  }
  await p.getByRole('button', { name: 'Sign in with wallet', exact: true }).click();
  await expect(p.getByRole('heading', { name: 'Your agents', exact: true })).toBeVisible();
  await p.getByText('Register an agent', { exact: true }).click();
  const keys = generateKeyPairSync('ed25519');
  await p.getByLabel('Agent name', { exact: true }).fill('Atlas research agent');
  await p
    .getByLabel('What does it do?')
    .fill('Researches public repositories for event participants.');
  await p.getByLabel('Agent endpoint').fill('https://agent.example.com');
  await p
    .getByLabel('Ed25519 public key')
    .fill(keys.publicKey.export({ format: 'pem', type: 'spki' }).toString());
  await p.getByRole('button', { name: 'Create ownership challenge' }).click();
  const challenge = await p.locator('pre.platform-code').innerText();
  await p
    .getByLabel('Agent signature')
    .fill(sign(null, Buffer.from(challenge), keys.privateKey).toString('base64url'));
  await p.getByRole('button', { name: 'Verify and register' }).click();
  await expect(p.getByRole('heading', { name: 'Atlas research agent', exact: true })).toBeVisible();
  const receiver = await context.newPage();
  await receiver.goto(portalOrigin + '/connect');
  const popupPromise = context.waitForEvent('page');
  await receiver.getByRole('button', { name: 'Connect with Leash' }).click();
  const popup = await popupPromise;
  await expect(popup.getByRole('heading', { name: 'Review access' })).toBeVisible();
  await expect(popup.getByText('Open research hackathon', { exact: true }).last()).toBeVisible();
  await expect(popup.getByText('tasks:read', { exact: true })).toBeVisible();
  await popup.getByRole('button', { name: 'Approve and connect agent' }).click();
  await expect(popup.getByRole('heading', { name: 'Your agent is connected.' })).toBeVisible();
  await popup.getByRole('button', { name: 'Return to the event' }).click();
  await expect(
    receiver.getByRole('button', { name: 'Read protected event resource' }),
  ).toBeVisible();
  await receiver.getByRole('button', { name: 'Read protected event resource' }).click();
  await expect(receiver.getByRole('status')).toContainText('your agent is authorized');
  await p.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(p.getByText('1 of 2 authorized calls', { exact: false })).toBeVisible();
  await p.getByRole('button', { name: 'Revoke connection', exact: true }).click();
  await expect(p.getByText('Researcher · Inactive', { exact: false })).toBeVisible();
  await receiver.getByRole('button', { name: 'Read protected event resource' }).click();
  await expect(receiver.getByRole('status')).toContainText('Access denied: inactive');
  await p.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(p.getByText('Denied: tasks:read', { exact: true })).toBeVisible();
  await p.getByRole('button', { name: 'For organizations' }).click();
  await p.getByLabel('Organization API key').fill(org.api_key);
  await p.getByRole('button', { name: 'Open organization workspace' }).click();
  await expect(p.getByRole('heading', { name: 'Open research sprint', exact: true })).toBeVisible();
  await expect(p.getByLabel('Name', { exact: true })).toBeVisible();
  await p.getByLabel('Name', { exact: true }).fill('Documentation task');
  await p.getByLabel('Rules and purpose').fill('Read documentation and return a summary.');
  await p.getByLabel('Exact resource identifier').fill('task:docs');
  await p
    .getByLabel('Access ends')
    .fill(new Date(Date.now() + 86400000).toISOString().slice(0, 16));
  await p.getByRole('button', { name: 'Publish event rules' }).click();
  await expect(p.getByRole('heading', { name: 'Documentation task', exact: true })).toBeVisible();
  const organizationCookie = (await context.cookies()).find(
    (cookie) => cookie.name === 'leash-platform-org',
  );
  assert.ok(
    organizationCookie && organizationCookie.httpOnly && organizationCookie.value !== org.api_key,
  );
  await p.goto(webOrigin + '/platform/organizations');
  await expect(p.getByRole('heading', { name: 'Your events and tasks' })).toBeVisible();
  const eventCard = p
    .locator('article')
    .filter({ has: p.getByRole('heading', { name: 'Open research sprint', exact: true }) });
  await eventCard.getByText('Integrate this event', { exact: true }).click();
  await expect(eventCard.locator('pre.platform-code')).toContainText(
    'REPLACE_WITH_YOUR_PRIVATE_KEY',
  );
  await expect(eventCard.locator('pre.platform-code')).toContainText(event.id);
  await expect(eventCard.locator('pre.platform-code')).toContainText(apiOrigin);
  const output = fileURLToPath(new URL('../../../artifacts/platform', import.meta.url));
  await mkdir(output, { recursive: true });
  await p.screenshot({ path: join(output, 'organization-desktop.png'), fullPage: true });
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Mobile layout overflows',
  );
  await p.screenshot({ path: join(output, 'organization-mobile.png'), fullPage: true });
  await p.getByRole('button', { name: 'Disconnect organization', exact: true }).click();
  await expect(p.getByLabel('Organization API key')).toBeVisible();
  assert.equal(
    (
      await globalThis.fetch(apiOrigin + '/v1/platform/events', {
        headers: { authorization: 'Bearer ' + organizationCookie.value },
      })
    ).status,
    401,
  );
  await p.goto(webOrigin + '/dashboard');
  await p.getByText('Workspace connection', { exact: true }).click();
  await p.getByLabel('Organization key', { exact: false }).fill(org.api_key);
  await p.getByRole('button', { name: 'Connect workspace', exact: true }).click();
  await expect(
    p.getByText('No requests yet. Create your first request above.', { exact: true }),
  ).toBeVisible();
  const dashboardCookie = (await context.cookies()).find((cookie) => cookie.name === 'onleash-org');
  assert.ok(dashboardCookie && dashboardCookie.httpOnly && dashboardCookie.value !== org.api_key);
  assert.equal(
    (
      await globalThis.fetch(apiOrigin + '/v1/agent-requests', {
        headers: { authorization: 'Bearer ' + dashboardCookie.value },
      })
    ).status,
    200,
  );
  await p.getByRole('button', { name: 'Disconnect', exact: true }).click();
  await expect
    .poll(
      async () =>
        (
          await globalThis.fetch(apiOrigin + '/v1/agent-requests', {
            headers: { authorization: 'Bearer ' + dashboardCookie.value },
          })
        ).status,
    )
    .toBe(401);
  await p.goto(webOrigin + '/platform');
  await p.getByRole('button', { name: 'For agent owners' }).click();
  await expect(p.getByRole('heading', { name: 'Your agents', exact: true })).toBeVisible();
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Owner mobile layout overflows',
  );
  await p.screenshot({ path: join(output, 'owner-mobile.png'), fullPage: true });
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.screenshot({ path: join(output, 'owner-desktop.png'), fullPage: true });
  api.kill();
  await new Promise((resolve) => api.once('exit', resolve));
  await p.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(p.locator('main').getByRole('alert')).toContainText('unavailable');
  globalThis.console.log(
    'Passed wallet sign-in, signed agent registration, consent popup, PKCE callback, protected resource enforcement, usage history, revocation, event creation, mobile layouts and API outage.',
  );
} finally {
  await browser?.close();
  for (const child of processes.reverse()) {
    if (child.exitCode === null && child.signalCode === null) {
      const exit = new Promise((resolve) => child.once('exit', resolve));
      child.kill();
      await exit;
    }
  }
  await sql?.end();
  if (created) await admin`DROP DATABASE ${admin(db)}`;
  await admin.end();
  await rm(dir, { recursive: true, force: true });
}
