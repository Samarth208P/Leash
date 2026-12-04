import { createIdentityClient } from './chain.js';
import { ONLEASH_SEPOLIA, resolveOnleashIdentity, verifyOnleashParent } from './onleash.js';

const [command, name, ...extra] = process.argv.slice(2);
if (extra.length || !((command === 'check-onleash' && !name) || (command === 'resolve' && name)))
  throw new Error('Usage: identity cli check-onleash | resolve <child.onleash.eth>');
const client = createIdentityClient(
  process.env.LEASH_SEPOLIA_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com',
);
if (command === 'resolve') {
  const result = await resolveOnleashIdentity(client, name!);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  if (!result.identity) process.exitCode = 1;
} else {
  const outcome = await verifyOnleashParent(client);
  process.stdout.write(
    JSON.stringify(
      { name: ONLEASH_SEPOLIA.parentName, chain_id: ONLEASH_SEPOLIA.chainId, ...outcome },
      null,
      2,
    ) + '\n',
  );
  if (outcome.result !== 'verified') process.exitCode = 1;
}
