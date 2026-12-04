# Local starter setup

## Prerequisites and zero spend

Use Node **22.16.0 or newer within Node 22** and **pnpm 11.9.0**. Manifests and the root lockfile are authoritative. No paid account is needed. If pnpm is absent, use `npx pnpm@11.9.0 install --frozen-lockfile` and prefix subsequent commands with `npx pnpm@11.9.0` instead of `pnpm`.

Docker is optional until database/runtime work begins. Use an existing free-eligible installation or a free local container engine; verify licensing applies to your use. Compose provides local PostgreSQL with a loopback-only port and named data volume. Existing native PostgreSQL is also an option; the API does not connect yet.

Foundry is a separate free Solidity toolchain. Its directories/configuration exist but no contracts/compiler pin are introduced yet. Read [contracts setup](../contracts/README.md). Model inference, RPC credentials, deployments and hosting remain unconfigured. No paid fallback services.

## Install and run

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| Command | Purpose |
| --- | --- |
| `pnpm dev:web` | Next.js shell on 127.0.0.1:3000 |
| `pnpm dev:portal` | Portal shell on 127.0.0.1:3001 |
| `pnpm dev:api` | Fastify shell on 127.0.0.1:3002; only GET `/health` |
| `pnpm check` | TypeScript, ESLint and Prettier checks |
| `pnpm build` | JS workspaces; empty Foundry workspace excluded |
| `pnpm db:up` | Optional local Postgres once Docker is running |
| `pnpm db:down` | Stop Postgres; retain data volume |
| `pnpm test` | Vitest; no product tests yet |
| `pnpm test:e2e` | Playwright; no product tests yet |

Ctrl+C stops development processes. Do not delete the database volume unless intentionally discarding local data. `/health` proves only that the server runs, not database or partner readiness.

## Environment and boundaries

App-local `.env.example` files contain placeholders/local-only configuration. Next.js apps can use `.env.local` when implementation begins. The API reads `PORT` from process environment; it does not load an env file or consume `DATABASE_URL` yet. Default ports need no files copied. Never put private values in `NEXT_PUBLIC_*` variables.

Private `@leash/*` packages use `workspace:*` links and empty TypeScript exports for Next.js/tsx development. Choose compiled server packaging when real cross-package imports are introduced. No domain types were invented from unfinished shared contracts.

Dependencies are pinned exactly. RainbowKit needs wagmi 2, so use 2.19.5; TypeScript 5.9.3 fits current lint tooling. Do not upgrade peer dependencies independently. Strict peer checking is enabled. Review new dependency build scripts before adding them to the allowlist.

Zod stays at 3.25.76 to satisfy the older ABI typing dependency in the wallet stack. An override unifies `use-sync-external-store` at 1.7.0, whose published peer range includes React 19. Vite is installed explicitly as Vitest's peer. Optional WebSocket native accelerators (`bufferutil`, `utf-8-validate`) are explicitly disabled; their JavaScript paths remain available. These choices resolve peer conflicts rather than disabling checks; revisit them when upgrading the wallet stack.

Prettier formats code/config, not Markdown, preserving the partner checklist and planning docs. ESLint uses flat TypeScript configuration. Framework-specific linting can be added with substantive UI work. No CI is enabled by this starter; local checks avoid assumptions about paid runner allowances.

Next.js automatic agent-rule/upgrade-file generation is disabled in both app configurations so the root `AGENTS.md`, `CLAUDE.md` and shared contribution guide stay authoritative. Dependency updates still require deliberate review; this setting does not replace that process.

## Validation limits

Empty test suites are not passing product tests. Add tests with features; do not use pass-with-no-tests to claim coverage. Download Playwright browsers separately when needed with `pnpm exec playwright install chromium`. Install does not execute testnet transactions, model downloads or hosted provisioning.

Sources: [pnpm workspace configuration](https://pnpm.io/pnpm-workspace_yaml), [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), and npm registry versions/peer requirements checked during scaffolding.
