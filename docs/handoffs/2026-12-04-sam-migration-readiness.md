# Backend migration readiness

**Please take note — significant change:** API startup and readiness now require the exact shipped migration ledger. **Impact:** an incompatible deployment or a database that misses the five-second check deadline fails startup or reports HTTP 503. **Action required:** package the migration SQL alongside the API and investigate mismatches before rollout. No database migration is required.

## Summary

- Startup and the readiness endpoint now check the applied version and checksum. Startup refuses to open the listener or start the queues on mismatch.
- Sam’s plan and the root project overview now distinguish the merged backend and participant UI from the hosted starter deployments and pending real adapters.

- Adds the [identity and governed-account research](https://github.com/Samarth208P/Leash/blob/sam/docs/identity-and-accounts/README.md), linked from both contributor plans and the relevant module READMEs. It distinguishes observed upstream contracts from pending Leash deployments and includes a read-only verification script. This documentation follow-up adds no chain writes, dependencies or shared API changes.

## Task and scope

Sam owns this change on branch `sam` against `main`. It builds on merged PRs #4 through #7 with no dependency on open peer work. Status is ready_for_review in [PR #8](https://github.com/Samarth208P/Leash/pull/8).

## Detailed work completed

The database module loads the same SQL artifact for migration and runtime verification, normalizes line endings before hashing, and caches the bundled checksum for the process lifetime. Concurrent readiness requests share one ledger read per API instance. Startup and HTTP checks have a five-second deadline. PostgreSQL also enforces a four-second statement timeout scoped to this read-only transaction. A timeout requests database cancellation and reports unavailable. The HTTP probe retains its slot through cancellation, then retries on the next request. Completed successes are never cached. Missing rows, unexpected versions, changed checksums and database errors yield the existing generic unavailable response. The runtime performs no writes during this check. Liveness remains independent.

## Validation

- Package builds, workspace and test typechecks, ESLint and the final `pnpm format:check` passed.

- `pnpm test` with local Docker PostgreSQL passed all 85 tests, including shared observations, delayed cancellation and recovery.
- `pnpm --filter @leash/api build` and `pnpm test:smoke` passed. The compiled application exited on checksum mismatch, started after repair, reported readiness 503 and liveness 200 on a future version, then recovered without a restart. With the ledger locked, concurrent probes returned 503, liveness stayed at 200, PostgreSQL released the waiting query before unlock and readiness recovered after unlock. Driver cancellation alone did not clear the waiter during the initial local test, which motivated the separate PostgreSQL statement timeout. These mutations used only the smoke test’s disposable database.
- Ran the compiled migration check against hosted Supabase with the configured runtime connection. Its read-only transaction and transaction-local statement timeout passed with the restricted runtime login.
- No changes to the wire format, migration SQL, runtime credentials, dependencies or chain behavior. The root README also explains the role of Supabase and the private schema. No frontend or chain acceptance claim.

- The read-only infrastructure diagnostic passed on Sepolia at safe block 12270394. ESLint and Prettier passed for the diagnostic. Local links and the matching shared-contract sections were checked.

## Setup, compatibility and risk

Deploy the matching API and migrations directory together. To roll back, revert this code and redeploy the compatible build. Preserve the ledger and application data. The probe checks what migrations were recorded; it does not detect manual edits to individual database objects or establish worker, adapter or sponsor readiness.

## AI and teammate handoff

[Repository note](https://github.com/Samarth208P/Leash/blob/sam/docs/handoffs/2026-12-04-sam-migration-readiness.md). Djay reviews the final head. Sam’s next provisioning task is persisted metadata and policy approval. The HTTP/worker deployment split and end-to-end adapter integration remain open.

## Review checklist

- [x] Reviewed the focused diff and preserved the shared contract.
- [x] Updated the setup guidance, plan and handoff.
- [x] Recorded actual validation and remaining limitations. No credentials are included.
