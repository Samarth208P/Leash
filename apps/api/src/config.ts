import { readFile } from 'node:fs/promises';
import { z } from 'zod';

// An empty value in a copied .env.example means unset.
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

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
      // GitHub verification is enabled only when all three are set.
      GITHUB_APP_ID: optional(z.string().regex(/^\d+$/)),
      GITHUB_APP_PRIVATE_KEY_FILE: optional(z.string().min(1)),
      LEASH_GITHUB_STATE_SECRET: optional(z.string().min(32)),
    })
    .refine(
      (value) =>
        [
          value.GITHUB_APP_ID,
          value.GITHUB_APP_PRIVATE_KEY_FILE,
          value.LEASH_GITHUB_STATE_SECRET,
        ].filter(Boolean).length %
          3 ===
        0,
      'Set GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY_FILE and LEASH_GITHUB_STATE_SECRET together',
    )
    .parse(env);
  return {
    ...config,
    signingKey: await readFile(config.LEASH_SIGNING_KEY_FILE, 'utf8'),
    githubPrivateKey: config.GITHUB_APP_PRIVATE_KEY_FILE
      ? await readFile(config.GITHUB_APP_PRIVATE_KEY_FILE, 'utf8')
      : undefined,
  };
}
