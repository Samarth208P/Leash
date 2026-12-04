import { verifyAgentEndpoint } from './endpoint-proof.js';
import type { Adapters } from './adapters.js';
import type { Database } from './database.js';
import { createChainCheck, type ChainAdapterConfig } from './services/chain-check.js';

export function createAdapters(
  config: ChainAdapterConfig,
  deps: { sql?: Database } = {},
): Adapters {
  const check = createChainCheck(config, deps.sql);
  return { ...(check ? { check } : {}), ...(deps.sql ? { verifyAgentEndpoint } : {}) };
}
