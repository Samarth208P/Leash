# Independent background queues

Date: 2026-12-04 (Asia/Calcutta)
Author / branch: sam / `sam`
Status: ready_for_review; unmerged
PR: https://github.com/Samarth208P/Leash/pull/6

## Task and scope

Owner: sam. Improve API queue isolation and lifecycle code quality. Acceptance: a blocked or failing queue cannot stall the other queue; each queue stays non-overlapping; shutdown stops polling and awaits active work. Paths: `apps/api/src/background.ts`, `apps/api/src/index.ts`, API tests/README and this note. Dependency: merged backend PR #4 (`e3574eb`); no dependency on djay's open participant PR #5, and no overlapping implementation files.

## Summary and detailed work

Previously, one busy flag guarded both provisioning/checks and webhook delivery. A slow check run held up deliveries; a thrown error skipped delivery altogether for that tick. The new small scheduler gives each queue its own active promise and 500 ms timer, retaining bounded concurrency and existing durable database leases. Error reporting passes only the queue name, never provider exceptions.

The entrypoint starts workers after migration validation and successful HTTP listen. Shutdown cancels both timers before draining HTTP and worker operations, and retains the database pool until the drain completes. Repeated scheduler stops reuse the same drain promise.

Five fake-timer regressions cover blocking in both directions, synchronous/asynchronous failure recovery, sanitized errors, no same-queue overlap, shutdown during both operations and shutdown before the first tick. These tests use controlled task doubles; they are scheduling evidence, not live provider or throughput evidence.

## Contracts and setup

No significant contract, schema, dependency, environment, consent, signing or chain changes. Maximum per-process background concurrency increases from one combined operation to one check run plus one delivery, using the existing ten-connection database pool. No teammate setup action. Roll back by reverting this changeset; no data migration or lease reset.

## Validation

- `pnpm exec vitest run apps/api/test/background.test.ts`: 5 passed.
- `TEST_DATABASE_URL=<local PostgreSQL> pnpm test`: 59 passed across six files, none skipped.
- `pnpm check`: package builds, TypeScript including tests, ESLint and Prettier passed.
- `pnpm --filter @leash/api build`: passed.
- `TEST_DATABASE_URL=<local PostgreSQL> pnpm test:smoke`: compiled HTTP startup, migrations, auth, public keys and request creation passed.
- `git diff --check`: passed. Self-reviewed the scheduler, entrypoint lifecycle and tests.

No UI or chain code changed; browser/Foundry/live-network checks are not part of this changeset. Production load testing remains unrun. Fake-timer tests establish shutdown draining; the Windows smoke run does not establish POSIX signal delivery behavior.

## Limitations and next actions

Implementation committed as `fe5028e` and pushed to `origin/sam`; PR #6 requests review from Dhananjay-alt. Sam: address review. Djay: review the final head. Real adapters, Sepolia evidence and hosted end-to-end acceptance remain pending. This does not establish a capacity/SLA improvement; it removes queue coupling. Adapters must still honor timeout/abort contracts. Existing README/plan references to PR #4 as proposed are historical wording; GitHub confirms it merged at `e3574eb`.
