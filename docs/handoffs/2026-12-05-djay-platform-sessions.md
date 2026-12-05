# Platform: organization sessions, token revoke and the PR 13 nits

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/26
Base: `main` at `a90af28` (PR #22 merged)

## Significant change notice

Three new platform routes, no migration. `POST /v1/platform/organization/session` exchanges the organization key for a one-hour session, and the `/platform` dashboard now keeps only that session in its cookie. `POST /v1/platform/tokens/revoke` deletes one connection token. Organization sessions live in `platform_sessions` with an `org:<id>` subject. Owner lookups now require a `0x` subject, so neither kind of session can act as the other.

## Summary

Fixes the four minor findings left from djay's review of sam's PR #13:

- **Organization key in a cookie.** `organizationSignIn` stored the long-lived key in the `leash-platform-org` cookie for an hour, and sign-out didn't invalidate anything. It now exchanges the key once for a session token, stores only the token, and sign-out deletes the session in Leash.
- **Portal disconnect left the token working.** `disconnectEvent` only cleared the cookie. It now calls `/tokens/revoke` first, then clears the cookie even if Leash is unreachable.
- **Unbounded `role` on `/connect-sessions`.** It now uses `.max(120)`, like `/connections`.
- **Disabling an agent is permanent.** `docs/agent-platform.md` already says re-enabling isn't supported, so the behavior stays. The dashboard now says so under the disable button, and the endpoint table says the key can't be registered again.

## Detailed work completed

- `apps/api/src/platform.ts`:
  - `organization(header)`: takes the organization key (`Bearer leash_…`) or an organization session. A session is checked against a disabled organization on every use and charges the same `org:<id>` bucket.
  - Only dashboard routes accept a session: list, publish and close events; organization connections, activity and revoke. `/connect-sessions`, `/exchange`, `/authorize` and `/tokens/revoke` still need the key.
  - `/organization/session`, `/organization/logout`, `/tokens/revoke`.
  - Owner session lookup adds `owner LIKE '0x%'`.
- `apps/web/src/app/platform/actions.ts`: session sign-in and sign-out as above.
- `apps/sample-portal/src/app/connect/actions.ts`: revoke on disconnect.
- `apps/web/src/app/platform/workspace.tsx`: permanence note under "Disable agent and its connections".
- Docs: `docs/agent-platform.md` (routes, integration step 5, disconnect and pruning notes) and `apps/web/README.md`.

## Contracts and setup

No schema, env or dependency change. `pruneExpired` already deletes expired `platform_sessions`, so organization sessions are cleaned up too. The main `/dashboard` (not `/platform`) still keeps the organization key in its own cookie. That's separate code, not part of this finding, and could get the same treatment later.

## Validation

- Prettier, ESLint, `pnpm -r typecheck` and `tsconfig.tests.json`: clean.
- `vitest run`: 171 passed (DB suites skipped).
- `test/platform.test.ts` against real Postgres, in a temporary schema the test creates and drops: 17 passed, including three new tests:
  - an organization session works on dashboard routes, not on owner or integration routes, stops working when the organization is disabled, and is deleted by logout;
  - `/tokens/revoke` ignores another organization's call, stops the revoked token, and leaves the connection's other tokens working;
  - a 121-character role on `/connect-sessions` is a 400.
- `pnpm --filter @leash/web build` and `pnpm --filter @leash/sample-portal build`: pass.
- Not checked by eye: the `/platform` organization sign-in in a browser.

## Review requests for sam

1. Is sharing `platform_sessions` with an `org:` subject acceptable, or would you rather have a separate table in a later migration?
2. Should `/connect-sessions` also accept a session, for a dashboard-driven integration? It doesn't today.

## Sam decision (2026-12-05)

Retain the shared session table with disjoint owner and org subjects, expiry, disabled-organization checks and logout invalidation. No separate table is needed for this scope. Keep `/connect-sessions` API-key-only, alongside exchange/authorize/token revocation: it belongs to the receiving backend. The guided dashboard generates configuration and invitations without granting integration authority to browser sessions.
