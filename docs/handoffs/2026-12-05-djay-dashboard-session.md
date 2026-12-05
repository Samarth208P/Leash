# Dashboard: organization session instead of the key

Date: 2026-12-05 (Asia/Calcutta)
Author / branch: djay / `djay`
Status: ready for review
PR: https://github.com/Samarth208P/Leash/pull/27
Base: `main` at `5e527cf` (PR #26 merged)

## Significant change notice

`/v1/agent-requests` routes now accept a one-hour organization session (from `POST /v1/platform/organization/session`, added in PR #26) as well as the organization key. No migration and no new route. Integration-only platform routes (`/connect-sessions`, `/exchange`, `/authorize`, `/tokens/revoke`) still require the key.

## Summary

Follow-up named in the PR #26 handoff. `/dashboard` kept the long-lived organization key in its `onleash-org` cookie for an hour, and disconnecting invalidated nothing. It now does what `/platform` does: exchange the key once for a session, keep only the session, and end it in Leash on disconnect.

Also marks M3 done in `djay.md`. The "Connect an existing agent" option, the agent-control signature step, and the decline message were already built.

## Detailed work completed

- `apps/api/src/app.ts`: `authenticateDashboard` takes `Bearer leash_…` (the key) or a 43-character organization session. A session must belong to an organization that isn't disabled, and it charges the same `org:<id>` bucket with the configured limit. The five `/v1/agent-requests` routes use it.
- `apps/api/src/platform.ts`: the platform dashboard routes use the same function, passed in as `decisions.authenticateDashboard`. The copy from PR #26 is gone; it had hardcoded the rate limit to 60.
- `apps/web/src/lib/organizer.ts`: `connectOrg` exchanges the key and stores only the session. `disconnectOrg` calls `/organization/logout`, then clears the cookie even if the API is unreachable.
- Docs: `docs/api-contract.md` (auth paragraph), `docs/agent-platform.md`, `apps/web/README.md`, `djay.md` (M3).

## Contracts and setup

No schema, env or dependency change. After deploy, a browser whose cookie still holds a key keeps working until the cookie expires (at most an hour), because key auth is unchanged.

## Validation

- Prettier, ESLint, `pnpm -r typecheck` and `tsconfig.tests.json`: clean.
- `vitest run`: 171 passed (DB suites skipped).
- `test/platform.test.ts` and `test/api.test.ts` against real Postgres, in temporary schemas the tests create and drop: 47 passed. The organization session test now also checks that a session works on `/v1/agent-requests`, an owner session doesn't, and logout ends it there too.
- `pnpm --filter @leash/web build`: pass.
- Not checked by eye: connecting and disconnecting on `/dashboard` in a browser.
