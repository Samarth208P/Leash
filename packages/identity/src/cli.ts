import { createIdentityClient } from './chain.js';
import { ONLEASH_SEPOLIA, verifyOnleashParent } from './onleash.js';

if (process.argv[2] !== 'check-onleash') throw new Error('Usage: identity cli check-onleash');
const client = createIdentityClient(
  process.env.LEASH_SEPOLIA_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com',
);
const outcome = await verifyOnleashParent(client);
process.stdout.write(
  `${JSON.stringify({ name: ONLEASH_SEPOLIA.parentName, chain_id: ONLEASH_SEPOLIA.chainId, ...outcome }, null, 2)}\n`,
);
if (outcome.result !== 'verified') process.exitCode = 1;
