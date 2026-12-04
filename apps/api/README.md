# @leash/api

Owner: sam. Fastify request/participant API, PostgreSQL state, durable check workers, signed results, transactional webhook outbox and transaction journal. Runtime integration lives in `src/integrations.ts`: optional Sepolia RPC configuration installs the real read-only ENS discovery adapter for direct `onleash.eth` agent subnames. Other services remain absent and return `503` or `unavailable`, never simulated success. The parent itself is not an agent record.

From root, install with `pnpm install --frozen-lockfile`, run `pnpm db:up`, and `pnpm build`. Generate an Ed25519 signing key with `node apps/api/dist/cli.js keygen <private-file-outside-repository>`; the command refuses to overwrite files and prints a separate setup-token secret once. Keep both persistent across restarts. Set file permissions for the service account (on Windows use a private user directory/NTFS ACLs). Copy `.env.example` to `.env` **inside apps/api** and fill the key path and generated secret. Env files are ignored; no automatic env-file loading is assumed.

From the repository root:

```sh
node --env-file=apps/api/.env apps/api/dist/cli.js migrate
node --env-file=apps/api/.env apps/api/dist/cli.js organization "Demo organizer"
node --env-file=apps/api/.env apps/api/dist/index.js
```

The organization command prints its random API key once. Save it securely. The database stores only its SHA-256 hash. A second invocation creates a different organization; it is not key rotation. There is no public organization-creation endpoint. `DATABASE_URL`, `LEASH_SIGNING_KEY_FILE`, `LEASH_SETUP_SECRET`, `PUBLIC_API_URL`, `HOST`, and `PORT` configure startup. Optional `LEASH_SEPOLIA_RPC_URL` enables real `ens_resolution` reads; omit it to disable. The example public RPC requires no key. Adapters are constructed once from loaded configuration, and refresh performs fresh reads. Missing provisioning, binding, policy and Part 1 integrations remain unavailable. See the [configuration inventory](../../docs/required-configuration.md) for remaining credentials.

Loopback is the default bind. Expose through an HTTPS reverse proxy with sanitized access logs; never log participant URLs, authorization or bodies. No permissive CORS or trusted forwarded IP headers are enabled. Frontends should call through their same-origin server. `PUBLIC_API_URL` must match the actual public HTTPS origin before issuing setup links.

`GET /health` reports process liveness. `GET /ready` checks the migration ledger/database; it explicitly reports missing integration wiring. It does not attest to live sponsor readiness. A missing database/configuration prevents startup. The server never silently changes to memory storage or auto-migrates production data.

See [API contract](../../docs/api-contract.md), [chain integration](../../docs/chain-integration.md), and [local setup](../../docs/local-setup.md). Build with `pnpm build`; run `pnpm check`. For PostgreSQL tests, set `TEST_DATABASE_URL` to an expendable local database, then `pnpm test`. Tests create and remove uniquely named `test_*` schemas, never truncate public application tables. The test role needs schema-creation permission. Without that variable PostgreSQL tests are explicitly skipped; CI always sets it.

The initial SQL migration uses explicit transactions, constraints, `FOR UPDATE SKIP LOCKED`, lease tokens and a transactional outbox. Drizzle remains installed but is not a second schema source. Migrations are checksummed under an advisory lock; never edit a migration after deployment. Only throwaway test schemas have used this migration so far. Workers can run in multiple processes; provider adapters must honor abort and reconcile by stable operation ID. A process dying after an external write can cause a retry, so the provider's idempotency contract is essential.

After database validation and HTTP startup, two independent workers poll every 500 ms: one for check runs and one for webhook deliveries. Each permits at most one active operation per process; slow or failing checks do not pause webhook delivery, and slow deliveries do not pause checks. PostgreSQL leases still coordinate multiple processes. SIGINT/SIGTERM stops both polling timers, drains active work and HTTP requests, then closes the database pool. Worker error logs identify the queue without including provider error text. Run `pnpm exec vitest run apps/api/test/background.test.ts` for deterministic scheduling/shutdown regressions without PostgreSQL.

Current operational limits: at most one active check run and one active delivery per process, no load-tested capacity/SLA, no automated expired-link renewal, no signing-key rotation endpoint, no database backup/retention policy or production deployment. Shutdown waits for active adapters to finish; adapters must honor their existing timeouts/AbortSignals. Refresh can re-check existing consented scope; an interactive proof that needs another participant action returns unavailable until a real integration handles that action. Personal wallet recovery remains outside this API. No personal private keys, GitHub credentials or model tokens belong in this database.
