/* global document, innerWidth */
import assert from 'node:assert/strict';
import process from 'node:process';
import { generateKeyPairSync, sign } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { mkdir } from 'node:fs/promises';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { chromium, expect as baseExpect } from '@playwright/test';
assert.equal(
  process.env.LEASH_HOSTED_SMOKE,
  '1',
  'Explicitly enable this test: it creates a labeled hosted test agent and revokes its connection.',
);
const webOrigin = 'https://onleash-pearl.vercel.app';
const portalOrigin = 'https://onleash-portal.vercel.app';
const expect = baseExpect.configure({ timeout: 30000 });
let browser, page;
try {
  browser = await chromium.launch(
    process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {},
  );
  const context = await browser.newContext(),
    p = await context.newPage(),
    operator = privateKeyToAccount(generatePrivateKey());
  context.setDefaultTimeout(30000);
  page = p;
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
  globalThis.console.log('Loaded hosted platform');
  await expect(p.getByRole('heading', { name: 'Your agents, your authority.' })).toBeVisible();
  if (!(await p.getByRole('button', { name: 'Sign in with wallet', exact: true }).isVisible())) {
    await p.getByRole('button', { name: 'Connect wallet', exact: true }).click();
    await p.getByRole('button', { name: 'Browser Wallet', exact: false }).click();
  }
  await p.getByRole('button', { name: 'Sign in with wallet', exact: true }).click();
  await expect(p.getByRole('heading', { name: 'Your agents', exact: true })).toBeVisible();
  globalThis.console.log('Signed in through hosted API');
  await p.getByText('Register an agent', { exact: true }).click();
  const keys = generateKeyPairSync('ed25519');
  await p.getByLabel('Agent name', { exact: true }).fill('Hosted smoke agent');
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
  await expect(p.getByRole('heading', { name: 'Hosted smoke agent', exact: true })).toBeVisible();
  globalThis.console.log('Registered signed test agent');
  const receiver = await context.newPage();
  await receiver.goto(portalOrigin + '/connect');
  const popupPromise = context.waitForEvent('page');
  await receiver.getByRole('button', { name: 'Connect with Leash' }).click();
  const popup = await popupPromise;
  await expect(popup.getByRole('heading', { name: 'Review access' })).toBeVisible();
  globalThis.console.log('Opened hosted consent popup');
  await expect(popup.getByText('Leash hosted demo', { exact: true }).last()).toBeVisible();
  await expect(popup.getByText('tasks:read', { exact: true })).toBeVisible();
  await popup.getByRole('button', { name: 'Approve and connect agent' }).click();
  await expect(popup.getByRole('heading', { name: 'Your agent is connected.' })).toBeVisible();
  globalThis.console.log('Approved scoped connection');
  await popup.getByRole('button', { name: 'Return to the event' }).click();
  await expect(
    receiver.getByRole('button', { name: 'Read protected event resource' }),
  ).toBeVisible();
  await receiver.getByRole('button', { name: 'Read protected event resource' }).click();
  await expect(receiver.getByRole('status')).toContainText('your agent is authorized');
  await p.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(p.getByText('1 of 20 authorized calls', { exact: false })).toBeVisible();
  await p.getByRole('button', { name: 'Revoke connection', exact: true }).click();
  await expect(p.getByText('Researcher · Inactive', { exact: false })).toBeVisible();
  await receiver.getByRole('button', { name: 'Read protected event resource' }).click();
  await expect(receiver.getByRole('status')).toContainText('Access denied: inactive');
  await p.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(p.getByText('Denied: tasks:read', { exact: true })).toBeVisible();

  await p.getByRole('button', { name: 'Disable agent and its connections' }).click();
  await expect(p.getByText('Agent key proven · Endpoint self-reported · Disabled')).toBeVisible();
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mkdir('artifacts/platform', { recursive: true });
  await p.screenshot({ path: 'artifacts/platform/hosted-owner-mobile.png', fullPage: true });
  await p.getByRole('button', { name: 'Sign out', exact: true }).click();
  globalThis.console.log(
    'Passed hosted wallet signatures, registration, cross-site consent popup, PKCE exchange, authorization, usage, revocation, disabled-agent cleanup and mobile layout.',
  );
} catch (error) {
  await mkdir('artifacts/platform', { recursive: true });
  await page?.screenshot({ path: 'artifacts/platform/hosted-failure.png', fullPage: true });
  throw error;
} finally {
  await browser?.close();
}
