import type { Adapters } from './adapters.js';

/** Integration entry point owned jointly with djay. Import real Part 1 functions here when implemented.
 * Keep empty until real services exist; never install test doubles in the running server.
 * Resource provisioning may compose identity/account helpers only after separately persisted approvals.
 * Check refreshes are read-only and must not call registration/configuration helpers. */
export const adapters: Adapters = {};
