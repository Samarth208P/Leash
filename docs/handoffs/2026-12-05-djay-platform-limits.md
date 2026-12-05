# Platform: per-connection decision limit and expired-row cleanup

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/19
Base: `main` at `c27c2ac` (PR #18 merged)

## Significant change notice

None to wire formats or storage, and no migration. `POST /v1/platform/authorize` now has its own rate budget, keyed per organization and connection, instead of sharing the organization's 60-a-minute bucket. Both background loops now delete expired one-time rows.

## Summary

Fixes two findings from djay's review of sam's PR #13:

- **Shared rate limit.** Every `/authorize` call used to count against the organization's single bucket, which also covers events, exchanges and qualification requests. One connected agent reloading a protected portal page 60 times a minute denied every other participant and the organization's own API calls.
- **Unbounded tables.** `/auth/challenge` is public and writes a challenge row and a rate-bucket row for every address given. Nothing deleted expired challenges, sessions, tokens, codes, connect sessions or rate windows.

A third finding, that a revoked connection can never be restored, is left as is on purpose. `docs/agent-platform.md` says one connection per event "including after revocation", to stop quota resets through repeated consent. The sample portal starts a session for anyone who clicks Connect, so a restore path would also let an owner undo an organization's revocation. Changing that needs a `revoked_by` column and a decision with sam.

## Detailed work completed

- `apps/api/src/app.ts`: organization key checking is split into `verifyOrganization` (no rate charge) and `authenticate` (check plus the `org:<id>` bucket). New option `authorizeRateLimit` (default 60).
- `apps/api/src/platform.ts`: `registerPlatform` takes `{ verifyOrganization, authorizeRateLimit }`. `/authorize` charges `authorize:<org>:<connection>` instead of the org bucket. The key includes the org, so another organization cannot drain a victim's budget by guessing a connection ID.
- `apps/api/src/database.ts`:
  - `pruneExpired(sql)` deletes, in batches of 1000 and one hour after expiry: platform challenges, owner sessions, connection tokens, codes, connect sessions with no remaining code, and rate windows older than the previous minute.
  - Connections, events, agents and decisions are history and are not pruned.
  - `throttled(ms, task)` runs a task at most once per interval.
- `apps/api/src/background.ts`: an optional `maintenance` queue. `index.ts` and `worker-main.ts` run `pruneExpired` about once a minute. The Vercel-hosted function has no loop; the separate worker covers hosted deployments.

## Contracts and setup

No API shape, schema, env or dependency change. A client that sends more than 60 decisions a minute for one connection now gets 429 for that connection only.

## Validation

- `tsc --noEmit`, ESLint and Prettier on `apps/api`: clean.
- `vitest run` in `apps/api`: 62 passed (DB suites skipped without `TEST_DATABASE_URL`). One new background test for the optional queue.
- `test/platform.test.ts` against real Postgres, in a temporary schema the test creates and drops: 14 passed, including two new tests:
  - A connection over its decision budget gets 429 while another connection is still served, and the org bucket does not move.
  - Pruning removes expired challenges, sessions, tokens and stale rate windows, while a live session and the connection stay.

## Limitations and next actions

- **Restoring revoked connections:** a product decision for sam and djay (see above).
- **Public challenge route:** still limited only per address and by the in-process per-IP plugin. Rows are now short-lived, but a global or IP limit that works behind Vercel's proxy is still open.
- **Smaller review findings, not addressed:** disabling an agent permanently burns its key; portal disconnect leaves the token valid for up to an hour; organization sign-in stores the full API key in a cookie; `/connect-sessions` `role` has no length bound.
