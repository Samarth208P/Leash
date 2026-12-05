/**
 * Renders the README images from source.html with the web app's own fonts and art.
 * Run from the repository root: node docs/readme/render.mjs
 * It drives the locally installed Chrome, so no browser download is needed.
 */
/* global console, document */
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const web = createRequire(join(root, 'apps/web/package.json'));
const font = (name) => join(dirname(web.resolve(`@fontsource/${name}/package.json`)), 'files');
const url = (path) => pathToFileURL(path).href;

const html = readFileSync(join(here, 'source.html'), 'utf8')
  .replaceAll('{{ANTON}}', url(font('anton')))
  .replaceAll('{{INTER}}', url(font('inter')))
  .replaceAll('{{ART}}', url(join(root, 'apps/web/public/art')));
const dir = mkdtempSync(join(tmpdir(), 'leash-readme-'));
const page = join(dir, 'index.html');
writeFileSync(page, html);

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const tab = await browser.newPage({
    viewport: { width: 1400, height: 900 },
    deviceScaleFactor: 1.5,
  });
  await tab.goto(url(page));
  await tab.evaluate(() => document.fonts.ready);
  for (const shot of await tab.locator('[data-shot]').all()) {
    const name = await shot.getAttribute('data-shot');
    await shot.screenshot({ path: join(here, `${name}.png`), omitBackground: true });
    console.log(`docs/readme/${name}.png`);
  }
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
