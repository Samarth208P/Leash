# @leash/api

Owner: sam. Fastify startup and `/health` only. No business routes, auth, database connection or partner calls.

From root: `pnpm dev:api`; GET http://127.0.0.1:3002/health. Build: `pnpm --filter @leash/api build`; compiled shell: `pnpm --filter @leash/api start`; check: `pnpm --filter @leash/api typecheck`.

`PORT` is read from process environment (default 3002). `.env.example` documents future `DATABASE_URL`; env-file loading and database schema/config are deferred. No secrets required. Optional local PostgreSQL: `pnpm db:up`. Never reuse the local-only Compose password publicly.

CORS/rate-limit, Drizzle and adapters are installed but not wired. No product tests exist. Workspace exports currently point to source for tsx/Next; choose compiled runtime packaging when introducing real cross-package server imports.
