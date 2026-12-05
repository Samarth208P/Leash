import { createIdentityClient } from './chain.js';
import { ONLEASH_SEPOLIA, resolveOnleashIdentity, verifyOnleashParent } from './onleash.js';
import { checkIdentityDeployment } from './readiness.js';

const [command, name, ...extra] = process.argv.slice(2);
if (
  extra.length ||
  !(
    ((command === 'check-onleash' || command === 'check-deployment') && !name) ||
    (command === 'resolve' && name)
  )
)
  throw new Error(
    'Usage: identity cli check-onleash | check-deployment | resolve <child.onleash.eth>',
  );
const client = (() => {
  try {
    return createIdentityClient(
      process.env.LEASH_SEPOLIA_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com',
    );
  } catch {
    // URL parser errors can include credentials from the environment.
    throw new Error('LEASH_SEPOLIA_RPC_URL must be HTTPS or a local loopback HTTP endpoint.');
  }
})();
if (command === 'check-deployment') {
  const result = await checkIdentityDeployment({
    client,
    config: {
      issuer: process.env.LEASH_ENS_ISSUER_ADDRESS,
      recordWriter: process.env.LEASH_ENS_WRITER_ADDRESS,
      executor: process.env.LEASH_EXECUTOR_ADDRESS,
      broadcaster: process.env.LEASH_BROADCASTER_ADDRESS,
      recovery: process.env.LEASH_RECOVERY_ADDRESS,
      receipt: process.env.LEASH_RECEIPT_ADDRESS,
      receiptOrganizer: process.env.LEASH_RECEIPT_ORGANIZER,
      maxFeePerGasWei: process.env.LEASH_MAX_FEE_WEI,
    },
  });
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  if (result.status !== 'observed') process.exitCode = 1;
} else if (command === 'resolve') {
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
