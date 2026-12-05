import { z } from 'zod';
import type { RuntimeOptions } from './server.js';

const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

/** Never surface validation input or secret values to a client or startup log. */
export function loadRuntimeConfig(env = process.env): RuntimeOptions {
  const config = z
    .object({
      LEASH_RUNTIME_URL: z.string().url(),
      LEASH_RUNTIME_SECRET: z.string().min(32),
      LEASH_AGENT_SEED: z.string().min(32),
      LEASH_RUNTIME_EXECUTOR_SEED: optional(z.string().min(32)),
      LEASH_RECEIPT_ADDRESS: optional(z.string().regex(/^0x[0-9a-fA-F]{40}$/)),
      LEASH_MAX_FEE_WEI: optional(z.string().regex(/^[1-9][0-9]{0,77}$/)),
    })
    .parse(env);
  return {
    origin: config.LEASH_RUNTIME_URL,
    secret: config.LEASH_RUNTIME_SECRET,
    seed: config.LEASH_AGENT_SEED,
    // The hosted API also uses the receipt address for read-only chain checks. Only the
    // independent runtime executor seed opts this process into receipt signing.
    ...(config.LEASH_RUNTIME_EXECUTOR_SEED
      ? {
          executorSeed: config.LEASH_RUNTIME_EXECUTOR_SEED,
          ...(config.LEASH_RECEIPT_ADDRESS ? { receipt: config.LEASH_RECEIPT_ADDRESS } : {}),
          ...(config.LEASH_MAX_FEE_WEI ? { maxGasPrice: BigInt(config.LEASH_MAX_FEE_WEI) } : {}),
        }
      : {}),
  };
}
