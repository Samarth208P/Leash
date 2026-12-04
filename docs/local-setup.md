# Local setup

Use Node **22.16.0 or newer within Node 22** and **pnpm 11.9.0**. The frozen lockfile is authoritative. The API uses hosted Supabase PostgreSQL; see [hosted setup](supabase-setup.md) for CLI linking, the private schema and restricted SQL credentials. Local PostgreSQL 17 / free-eligible Docker Compose remains optional for isolated tests and CI, bound to loopback with its named volume retained. Web shells run independently.

Solidity tests require free Foundry **v1.10.1**, available from [official releases](https://github.com/foundry-rs/foundry/releases/tag/v1.10.1). Verify `forge --version` and PATH. First compilation downloads solc 0.8.35. No paid services are used. `onleash.eth` and its resolver/subregistry are deployed on Sepolia using a dedicated faucet-funded wallet; automatic chain provisioning remains unconfigured. See [required configuration](required-configuration.md) and [djay's fresh-PC guide](djay-local-setup.md).

## Build and configure

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm build
node apps/api/dist/cli.js keygen <private-file-outside-repository>
```

The last command prints a setup secret once. Protect both, retain them across restarts and never commit them. Copy `apps/api/.env.example` to `apps/api/.env` without overwriting an existing file, then fill the private SQL DSN/schema, key path and secret. Independent local APIs require an isolated schema/project; do not mix separate signing/setup identities in the shared schema. The API does not automatically load files. After the administrator has provisioned/migrated/hardened the hosted schema, from root:

```sh
node --env-file=apps/api/.env apps/api/dist/cli.js organization "Demo organizer"
node --env-file=apps/api/.env apps/api/dist/index.js
```

Save the organization API key printed once. Use it as a Bearer token for `/v1` routes. Migrations are explicit, checksummed and repeatable. For watch mode, export the same variables into your shell, then `pnpm dev:api`; `pnpm dev` also starts both web shells. `/health` checks process liveness; `/ready` checks database readiness and reports missing adapters. For governed onboarding, configure the GitHub callback, managed runtime and signer roles in the [operating guide](identity-governance-operations.md). See [API README](../apps/api/README.md), [API contract](api-contract.md) and [chain integration](chain-integration.md).

| Command | Purpose |
| --- | --- |
| `pnpm dev:web` | Next.js shell on 127.0.0.1:3000 |
| `pnpm dev:portal` | Portal shell on 127.0.0.1:3001 |
| `pnpm dev:api` | API on 127.0.0.1:3002; requires environment |
| `pnpm chain:check` | Read-only onleash.eth deployment check on Sepolia; no key required |
| `pnpm github:check` | Setup-only live App/installation/repository-token check; private key stays outside Git |
| `pnpm supabase:link` | Link pinned Supabase CLI to the configured hosted project; no schema reset |
| `pnpm check` | Build packages, strict TypeScript including tests, ESLint and Prettier |
| `pnpm build` | JavaScript packages/apps; Foundry remains separate |
| `pnpm test` | Unit tests and configured PostgreSQL integration tests |
| `pnpm test:smoke` | Compiled API over HTTP in a temporary database; build first |
| `pnpm --filter @leash/contracts test` | Foundry receipt and Bloxchain tests |
| `pnpm db:down` | Stop database without deleting its volume |

For integration/smoke tests, start the optional local test database with `pnpm db:up` and set `TEST_DATABASE_URL`. PowerShell: `$env:TEST_DATABASE_URL='postgres://leash:leash_local_only@127.0.0.1:5432/leash'`. POSIX shells: `export TEST_DATABASE_URL=...`. Integration tests create/drop unique `test_*` schemas. Smoke creates/drops its own `smoke_*` database and needs `CREATEDB`. Never point these suites at hosted Supabase or production. Database tests explicitly skip without the variable; smoke refuses to run. CI always supplies an isolated database. Playwright has no product scenarios yet; no browser acceptance is claimed.

## Dependencies and CI

Shared/identity packages export compiled ESM/declarations; `build:packages` runs before development/checking. Server imports use `.js` paths. Explicit Postgres SQL migrations are the schema source; installed Drizzle is not a competing migration system.

Dependencies remain pinned with strict peers. Preserve starter wallet-stack peer overrides and disabled optional WebSocket native accelerators when upgrading. Prettier ignores Markdown to preserve the partner checklist. Next.js automatic agent-rule generation remains disabled.

**Backend CI** runs only in public `Samarth208P/Leash` on standard Ubuntu runners. GitHub operations use Samarth208P only. Actions are commit-pinned, tokens read-only, checkout credentials not persisted, and no deploy secrets or cache/artifact uploads are used. CI installs the frozen lockfile, checks/tests/builds JS, then runs compiled smoke and Foundry. Standard runners are free for public repositories ([GitHub billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)); no paid runner/private-repository fallback exists.

Before large-organization deployment, complete real adapters/chain acceptance, identity-provider integration, key rotation/recovery, backups/retention, monitoring and capacity/security validation. Tests establish the tested behavior, not an enterprise SLA or sponsor qualification.
