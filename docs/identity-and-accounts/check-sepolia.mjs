import assert from 'node:assert/strict';

// Node 22+. Public, read-only calls only. No signer, dependencies, or credentials.
const url = 'https://ethereum-sepolia-rpc.publicnode.com';
async function rpc(method, params) {
  const response = await globalThis.fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: globalThis.AbortSignal.timeout(12000),
  });
  assert.ok(response.ok, String(response.status));
  const { result, error } = await response.json();
  assert.ok(!error && result != null, 'RPC unavailable: ' + method + ' ' + JSON.stringify(error));
  return result;
}
const chain = await rpc('eth_chainId', []);
assert.equal(Number(chain), 11155111);
const block = await rpc('eth_getBlockByNumber', ['safe', false]);
const tag = block.number;
const registry = '0x8004a818bfb912233c491871b3d84c89a494bd9e';
const factory = '0xd0b7fb73518a6f02a06213c909ecb9f410c48da8';
const accountTemplate = '0xcd82b509a099b69e612ebc8c20bbe9f900b17402';
const slot = await rpc('eth_getStorageAt', [
  registry,
  '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc',
  tag,
]);
const implementation = '0x' + slot.slice(-40);
assert.equal(
  implementation,
  '0x7274e874ca62410a93bd8bf61c69d8045e399c02',
  'Registry implementation changed; review upstream before proceeding',
);
for (const address of [registry, implementation, factory, accountTemplate])
  assert.ok((await rpc('eth_getCode', [address, tag])).length > 2, 'Missing contract ' + address);
const erc721 = await rpc('eth_call', [
  { to: registry, data: '0x01ffc9a780ac58cd' + '0'.repeat(56) },
  tag,
]);
assert.equal(BigInt(erc721), 1n);
assert.equal(
  (await rpc('eth_getBlockByNumber', [tag, false])).hash,
  block.hash,
  'Block changed; rerun',
);
globalThis.console.log(
  JSON.stringify(
    {
      chain: Number(chain),
      block: Number(tag),
      hash: block.hash,
      registry,
      implementation,
      factory,
      accountTemplate,
      erc721: true,
    },
    null,
    2,
  ),
);
