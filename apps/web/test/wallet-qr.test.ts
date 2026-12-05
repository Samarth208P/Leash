import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

test('the installed wallet QR renderer accepts a WalletConnect URI', async () => {
  const require = createRequire(import.meta.url);
  const rainbowRequire = createRequire(require.resolve('@rainbow-me/rainbowkit'));
  const { Cuer } = await import(pathToFileURL(rainbowRequire.resolve('cuer')).href);
  const uri = `wc:${'a'.repeat(64)}@2?relay-protocol=irn&symKey=${'b'.repeat(64)}`;
  const markup = renderToStaticMarkup(createElement(Cuer, { value: uri }));
  expect(markup).toContain('<svg');
  expect(markup).toContain('<path');
});
