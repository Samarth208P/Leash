import type { Adapters } from './adapters.js';
import { unavailable } from './adapters.js';
import { createIdentityClient, verifyOnleashDiscovery } from '@leash/identity';

/** Integration entry point owned jointly with djay. Import real Part 1 functions here when implemented.
 * ENS discovery is read-only. Missing services stay unavailable; never install test doubles.
 * Resource provisioning may compose identity/account helpers only after separately persisted approvals.
 * Check refreshes are read-only and must not call registration/configuration helpers. */
export function createAdapters(config: { LEASH_SEPOLIA_RPC_URL?: string | undefined }): Adapters {
  if (!config.LEASH_SEPOLIA_RPC_URL) return {};
  const client = createIdentityClient(config.LEASH_SEPOLIA_RPC_URL);
  return {
    check: async ({ name, agent, signal }) => {
      signal.throwIfAborted();
      if (name !== 'ens_resolution') return unavailable('check_adapter_not_configured');
      if (!agent) return unavailable('agent_unavailable');
      const outcome = await verifyOnleashDiscovery(client, agent);
      signal.throwIfAborted();
      return outcome;
    },
  };
}
