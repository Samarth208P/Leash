import { readFile } from 'node:fs/promises';
import { z } from 'zod';

export async function loadConfig(env = process.env) {
  const config = z
    .object({
      DATABASE_URL: z.string().url(),
      DATABASE_SCHEMA: z
        .string()
        .regex(/^[a-z_][a-z0-9_]*$/)
        .default('public'),
      LEASH_SIGNING_KEY_FILE: z.string().min(1),
      LEASH_SETUP_SECRET: z.string().min(32),
      PUBLIC_API_URL: z.string().url().default('http://127.0.0.1:3002'),
      HOST: z.string().default('127.0.0.1'),
      PORT: z.coerce.number().int().min(1).max(65535).default(3002),
      LEASH_ENS_ISSUER_ADDRESS: z
        .string()
        .regex(/^0x[0-9A-Fa-f]{40}$/)
        .optional(),
      LEASH_ENS_WRITER_ADDRESS: z
        .string()
        .regex(/^0x[0-9A-Fa-f]{40}$/)
        .optional(),
      LEASH_RECEIPT_ADDRESS: z
        .string()
        .regex(/^0x[0-9A-Fa-f]{40}$/)
        .optional(),
      LEASH_SEPOLIA_RPC_URL: z.string().url().optional(),
    })
    .parse(env);
  return { ...config, signingKey: await readFile(config.LEASH_SIGNING_KEY_FILE, 'utf8') };
}
