# Durable onboarding backend and local identity enforcement

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: sam / `sam`
Status: ready_for_review; unmerged
PR: https://github.com/Samarth208P/Leash/pull/4

**Please take note — significant change:** this introduces persistent API/schema, consent/challenge, signing and account-policy contracts plus GitHub CI. **Impact:** djay's consumers must implement the v1 wire schemas and real adapters; the API now needs PostgreSQL and persistent secrets. **Action required:** review these shared interfaces and custody boundaries before integration/merge, follow local setup and apply the explicit migration.

## Summary

- Replaced the health-only API with tenant-scoped requests, participant capabilities, durable processing/refresh and signed results/webhooks.
- Implemented wallet/agent proofs and research-backed ENSv2/ERC-8004/Bloxchain helpers, a nonce-safe transaction journal and a receipt contract.
- Added PostgreSQL/security/chain-helper tests, actual local Bloxchain enforcement tests, compiled HTTP smoke, setup/research/feedback docs and CI restricted to Samarth208P/Leash.
- Frontends and Part 1 runtime modules remain starter implementations. Runtime adapters are empty and report unavailable; test doubles exist only in tests. No live integration is claimed.

## Detailed completed work

`packages/shared` owns strict Zod wire schemas, all named outcomes and check-specific success semantics. Creation requires consent, read-only repository scope and a bounded deadline. Adds separate ENS resolution/account-policy checks and explicit operator/executor/broadcaster/recovery roles. Both work-plan shared sections were updated together. Shared/identity exports now support compiled Node ESM.

`apps/api` uses hashed organization credentials, request-scoped expiring capabilities, persistent rate quotas, bounded input and tenant-safe queries/cursors. Creation/refresh keys are idempotent; concurrent retries cannot create extra requests/runs. Participant challenges are random, one-use, scoped and atomically consumed; replacement challenges fence older verification results. Endpoint and GitHub installation claims require real verifiers.

The checksummed SQL migration creates requests, agents, runs, checkpoints, outcomes, challenges, quotas, outbox and signed-transaction journal. Explicit SQL is the schema source; Drizzle is not a second migration system. Worker leases use PostgreSQL SKIP LOCKED and tokens; completed steps survive reconnects. Adapters must reconcile external side effects by operation ID. Transaction/publication digests use deterministic field ordering, including after PostgreSQL JSONB reorders stored objects; regressions exercise restoration. Fresh revoked consent prevents later checks. Partial failures retain successful independent observations and expose failed steps. Refresh hides stale selected successes until new observations exist.

Ed25519 envelopes bind exact encoded bytes/key ID. JWKS exposes only the public key. Receiver helper validates audience, expiry, consent and required-check freshness. Result and webhook enqueue commit atomically. Delivery retries preserve bytes/ID with bounded backoff; expired eighth leases do not cause a ninth send. Public-HTTPS egress rejects private/mixed DNS addresses, pins the validated IP, disallows redirects and bounds timeouts/body handling.

`packages/identity` provides EIP-191 EOA and Ed25519 agent proofs; ENSv2/8004 publication digests and same-block readback; pinned Bloxchain factory/policy helpers; durable pre-broadcast transaction persistence and nonce allocation. It requires explicit approval digests and injected signers. The chain client disables uncontrolled CCIP HTTP reads. Policy separates executor signing and broadcasting because the installed Bloxchain contract rejects assigning both to one role. Inner execution outcome is checked, not just outer receipt status.

`ResearchReceipt` authorizes a governed contract account per request/expiry, supports revocation and idempotent identical receipts, and rejects unauthorized/conflicting submissions. Real Bloxchain local tests use owner-signed configuration and separate broadcaster/executor roles to prove allowed receipt and forbidden target/admin behavior. This is local EVM evidence only.

## Validation

### Djay review corrections

Review: https://github.com/Samarth208P/Leash/pull/4#pullrequestreview-6185304004 (reviewed head `38bb6d1`). Owner: sam; status: ready_for_review; unmerged. Changes are confined to API code/tests, API documentation and this existing PR/handoff. Djay's participant flow depends on this prerequisite PR merging first, then syncing `main` into `djay`.

**Please take note — significant change:** transient consent refresh failures no longer overwrite the stored consent decision. **Impact:** a new refresh can recover while the prior consent remains verified and unexpired; the failing run and its resumed checkpoints still block later checks. **Action required:** djay must re-review consent recovery and the final head before merge. Actual revoked/expired consent remains blocked; no schema, environment or adapter interface change is required.

- `apps/api/src/worker.ts`: persist verified/failed consent decisions separately from unavailable run outcomes; restore the current run's consent checkpoint before work resumes. A transient outage remains visible in signed results. Previously overwritten stored decisions are not automatically repaired.
- `apps/api/src/app.ts`: compare pagination anchors inside PostgreSQL at full timestamp precision while preserving organization scoping; return 201 only for the winning insert and 200 for concurrent replays; build list views sequentially so a page cannot enqueue 100 simultaneous transactions on the shared pool. Views remain individually consistent, not a single page-wide snapshot.
- `apps/api/test/api.test.ts`: regressions cover microsecond ordering/UUID ties, concurrent response statuses, thrown/missing/unavailable consent verifiers, resumed unavailable checkpoints, expired consent and persistent revocation. Seven assertions failed against the prior implementation; the corrected API suite passes all 22 tests.
- Validation: `TEST_DATABASE_URL=<local PostgreSQL> pnpm test` passed all **54 tests across five files**, none skipped; `pnpm check` passed TypeScript, ESLint and Prettier; `pnpm --filter @leash/api build` and `TEST_DATABASE_URL=<local PostgreSQL> pnpm test:smoke` passed; `git diff --check` passed. The API's 22-test suite passed again after the final fixture/type corrections. No new live-chain or frontend evidence is claimed for these API-only fixes; unchanged Solidity/frontend builds are left to CI. The list change bounds concurrency but does not establish production capacity or latency; load testing remains deferred.

### Original backend validation

- `pnpm install --frozen-lockfile`: passed; CI repeats from a clean checkout.
- `TEST_DATABASE_URL=<local PostgreSQL> pnpm test`: **48 passed across five files**, none skipped. Includes tenant isolation, concurrent retries, expired links, challenge replay, durable lease recovery/reconnect, fresh refresh/revocation, signature admission, outbox and transaction nonce recovery. Database suite creates unique throwaway schemas; provider/chain clients are labeled doubles.
- `pnpm check`: passed strict app/package/test TypeScript, ESLint and Prettier.
- `pnpm build`: passed all eight JavaScript workspaces, including unchanged web shells; API rebuilt after the retry fix.
- `TEST_DATABASE_URL=<local PostgreSQL> pnpm test:smoke`: passed actual compiled Node startup, migration replay, HTTP readiness/auth/JWKS/request creation with an isolated temporary database.
- `forge test --root contracts` with Foundry v1.10.1: **11 passed**, including 256 fuzz cases. Upstream compiler warnings are not suppressed; via IR is needed for the upstream contract compilation.
- Shared-plan parity, local Markdown links, preserved partner-checklist SHA256 and `git diff --check` reviewed. No frontend implementation/browser acceptance performed.
- Integration-guide follow-up: rechecked routes, adapter signatures, package exports, current verifier limits, Markdown links, both-plan parity, PowerShell example syntax and diff hygiene against the implementation. No runtime behavior changed; the existing CI still runs on the pushed documentation head.
- [GitHub Backend CI](https://github.com/Samarth208P/Leash/actions/workflows/ci.yml) runs on PR/push with PostgreSQL and pinned tools. Consult final PR checks for the head/run result; this note is not an assertion of an unobserved hosted result.

## Setup, risk and rollback

Follow `docs/local-setup.md` and `apps/api/README.md`. Generate signing key outside the repo, retain setup secret, migrate explicitly, create organization credential via CLI and export environment. No real credentials or deployed resources are checked in. New direct contract dependencies pin OpenZeppelin 5.6.1. No UI dependencies upgraded. CI uses standard public-repository runners, read-only token, no deployment secrets or artifact/cache uploads; authenticated operations use Samarth208P only.

No production database has been migrated. Do not edit migration 0001 after deployment. Stop the new server and restore the prior app for code rollback; preserve database backups/signing keys/journal and reconcile on-chain transactions before resuming. Do not drop persisted data or reset nonce counters as a rollback shortcut. There is no automated key rotation, database backup/retention scheduler, queue operations UI, link renewal or fee replacement. These are documented operational gaps, not implied enterprise readiness.

## Next owners and acceptance limits

Use [Djay's integration guide](../djay-integration-guide.md) as the step-by-step handover. It covers branch synchronization, local setup, exact adapter obligations, UI routing, consent/proof order, durable receiver deduplication and superseded-run handling, chain approval/persistence gaps, validation and troubleshooting. This follow-up changes documentation only; it does not implement or imply completed Part 1 services.

1. **djay:** review PR/shared contracts; implement authenticated consent, installation state verification, bounded agent/runtime/check adapters and receiver signature verification; connect through `src/integrations.ts`. Generic onboarding consent cannot authorize publication or policy transactions.
2. **sam:** with a controlled ENSv2 parent and faucet-funded test keys, verify actual deployments, run registration/resolution/policy/readback and collect mined permitted/rejected evidence. No such local configuration exists yet, per the user. Check `docs/chain-integration.md` for custody, recovery, gas and nonce boundaries.
3. **Both:** exercise full real flow, hosted demo, load/security/operational validation, public evidence/video and sponsor feedback submission. FEEDBACK.md contains actual local observations; the form is not submitted. Keep PARTNER_REQUIREMENTS.md unchanged until evidence is available and changes are agreed.

M0/live M1/M2 and partner G0–G3 are not complete. Test doubles and local contract execution cannot satisfy real-network acceptance. Request the other human's review for the final head; do not auto-merge or delete persistent branches.
